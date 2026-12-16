import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { Card, PublicGuest, RSVP_ANSWERS, type RsvpAnswer } from "./model";

export { RSVP_ANSWERS, type RsvpAnswer };

/**
 * Storage for published cards and images.
 * - With BLOB_READ_WRITE_TOKEN (or Vercel OIDC + BLOB_STORE_ID): a private Vercel Blob store.
 *   Cards can hold phone numbers; images are served by /api/file under unguessable names.
 * - Without it (local dev): files under .data/ served by /api/file.
 */
const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL = path.join(process.cwd(), ".data");

/** `via`: where the letter was made (the web app, or the API / MCP an agent uses). Read by scripts/funnel.mjs. */
export type Via = "app" | "api";
/** `key`: a hash. Empty once its owner turned off the edit links: then only their account opens it. */
type Stored = { card: Card; key: string; createdAt: number; updatedAt: number; guests?: PublicGuest[]; via?: Via };

export const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");

async function readJson(pathname: string): Promise<unknown | null> {
  if (useBlob) {
    const res = await get(pathname, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return JSON.parse(await new Response(res.stream).text());
  }
  try {
    return JSON.parse(await readFile(path.join(LOCAL, pathname), "utf8"));
  } catch {
    return null;
  }
}

async function writeJson(pathname: string, data: unknown) {
  const body = JSON.stringify(data);
  if (useBlob) {
    await put(pathname, body, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }
  const file = path.join(LOCAL, pathname);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function loadCard(id: string): Promise<Card | null> {
  return (await loadPublished(id))?.card ?? null;
}

/**
 * A published letter as one guest sees it: the card plus *only* that guest's name.
 * The guest list itself never leaves the server. `guestId`: the link is a guest's own, even if the host only
 * had their phone or email and no name.
 */
export async function loadPublished(id: string, guestId?: string): Promise<{ card: Card; guestName?: string; guestId?: string; updatedAt?: number } | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  const parsed = Card.safeParse(raw?.card);
  if (!raw || !parsed.success) return null;
  const guest = guestId ? raw.guests?.find((g) => g.id === guestId) : undefined;
  return { card: parsed.data, guestName: guest?.name || undefined, guestId: guest?.id, updatedAt: raw.updatedAt };
}

/**
 * What opens a letter to its owner: its edit key, or OWNER, which only lib/account/access.server.ts hands out,
 * after checking that the session's account owns this very letter.
 */
export const OWNER = Symbol("owner");
export type Proof = string | typeof OWNER;

const opens = (raw: Stored, proof: Proof) => {
  if (proof === OWNER) return true;
  const is = Buffer.from(raw.key), given = Buffer.from(hashKey(proof as string));
  return !!proof && is.length === given.length && timingSafeEqual(is, given);
};

/** The stored letter, only for its owner. */
async function owned(id: string, proof: Proof): Promise<Stored | null> {
  if (!/^[\w-]{6,32}$/.test(id) || !proof) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  return raw && opens(raw, proof) ? raw : null;
}

export async function loadCardForEdit(id: string, proof: Proof): Promise<Card | null> {
  const raw = await owned(id, proof);
  const parsed = Card.safeParse(raw?.card);
  return raw && parsed.success ? parsed.data : null;
}

/** When the letter last changed (cache key for rendered images). */
export async function letterVersion(id: string): Promise<number | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  return raw ? raw.updatedAt : null;
}

/* ───────────── Deleting ───────────── */

/** Uploaded/generated images a letter uses (they're per-upload, so they go with it). */
export function imagesOf(card: unknown): string[] {
  const names = new Set<string>();
  JSON.stringify(card ?? {}, (_k, v) => {
    const m = typeof v === "string" && v.match(/^\/api\/file\/([\w-]+\.\w+)$/);
    if (m) names.add(m[1]);
    return v;
  });
  return [...names];
}

async function removePaths(paths: string[]) {
  if (!paths.length) return;
  if (useBlob) await del(paths);
  else await Promise.all(paths.map((p) => rm(path.join(LOCAL, p), { force: true })));
}

/** Delete a published letter for good: the card, its guest list, its RSVP answers and its images, except those in `keep`. */
export async function deleteCard(id: string, proof: Proof, keep: string[] = []): Promise<boolean> {
  const raw = await owned(id, proof);
  if (!raw) return false;
  const answers = (await listPaths(`rsvp/${id}/`)).map((a) => a.pathname);
  const rating = (await listPaths("ratings/")).filter((p) => isLetterRating(p.pathname, id)).map((p) => p.pathname);
  await removePaths([...answers, ...rating, ...imagesOf(raw.card).filter((n) => !keep.includes(n)).map((n) => `img/${n}`), `mail/sent/${id}.json`, `cards/${id}.json`]);
  return true;
}

/* ───────────── RSVP answers ─────────────
 * One file per guest: rsvp/<letter>/<guest>~<answer>. The answer lives in the name, so the whole
 * log is a single listing (no reads, no read-modify-write races); answering again replaces it.
 * On the shared link: rsvp/<letter>/anon-<device>~<answer>~<name in base64url>. The device token is
 * random and stays between that browser and the store, so only they can change their answer.
 */
export type RsvpRecord = { guestId: string | null; name: string | null; answer: RsvpAnswer; at: string };
/** Enough for any real event; stops a shared link from being filled with made-up names. */
const MAX_SHARED = 500;

async function listPaths(prefix: string): Promise<{ pathname: string; at: Date }[]> {
  if (useBlob) {
    const out: { pathname: string; at: Date }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      out.push(...page.blobs.map((b) => ({ pathname: b.pathname, at: b.uploadedAt })));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  }
  const dir = path.join(LOCAL, prefix);
  const files = await readdir(dir).catch(() => [] as string[]);
  return Promise.all(files.map(async (f) => ({ pathname: `${prefix}${f}`, at: (await stat(path.join(dir, f))).mtime })));
}

/** Someone on the shared link: the name they gave and their browser's own token. */
export type SharedGuest = { name?: string; device?: string };

/** Record an answer. False when the shared link already holds as many as it takes. */
export async function saveRsvp(id: string, who: string | SharedGuest, answer: RsvpAnswer): Promise<boolean> {
  const shared = typeof who !== "string";
  const key = shared ? `anon-${who.device ?? randomBytes(5).toString("hex")}` : who;
  const prefix = `rsvp/${id}/${key}~`;
  const all = (await listPaths(`rsvp/${id}/`)).map((p) => p.pathname);
  const old = all.filter((p) => p.startsWith(prefix));
  if (shared && !old.length && all.filter((p) => p.startsWith(`rsvp/${id}/anon-`)).length >= MAX_SHARED) return false;
  const pathname = `${prefix}${answer}${shared && who.name ? `~${Buffer.from(who.name).toString("base64url")}` : ""}`;
  // the new answer is in before the old one goes, so a failure in between never loses it
  if (useBlob) await put(pathname, new Date().toISOString(), { access: "private", contentType: "text/plain", addRandomSuffix: false, allowOverwrite: true });
  else {
    await mkdir(path.join(LOCAL, `rsvp/${id}`), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), new Date().toISOString());
  }
  await removePaths(old.filter((p) => p !== pathname));
  return true;
}

export async function listRsvps(id: string): Promise<RsvpRecord[]> {
  // one per person, the latest, even if two of their answers crossed
  const latest = new Map<string, RsvpRecord>();
  const files = (await listPaths(`rsvp/${id}/`)).sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const { pathname, at } of files) {
    const [who, answer, name] = pathname.slice(`rsvp/${id}/`.length).split("~");
    if (!RSVP_ANSWERS.includes(answer as RsvpAnswer)) continue;
    latest.set(who, {
      guestId: who.startsWith("anon-") ? null : who, name: name ? Buffer.from(name, "base64url").toString() : null,
      answer: answer as RsvpAnswer, at: at.toISOString(),
    });
  }
  return [...latest.values()];
}

/** A published letter's guest list (names + ids). Server-side only: never sent to a guest page. */
export async function loadGuests(id: string): Promise<PublicGuest[] | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  return raw ? raw.guests ?? [] : null;
}

/** Only its account can change it now. */
export const isLocked = async (id: string) => ((await readJson(`cards/${id}.json`)) as Stored | null)?.key === "";

/** Turns off every edit link there is, for good: no key opens it again. The links of its guests don't change. */
export async function lockCard(id: string) {
  const raw = await owned(id, OWNER);
  if (raw) await writeJson(`cards/${id}.json`, { ...raw, key: "" } satisfies Stored);
}

/** Create (no existing) or overwrite (by its owner) a published card. A new one needs a key. */
export async function saveCard(id: string, card: Card, proof: Proof, guests: PublicGuest[] = [], via?: Via) {
  const existing = (await readJson(`cards/${id}.json`)) as Stored | null;
  if (existing ? !opens(existing, proof) : typeof proof !== "string") return false;
  const now = Date.now();
  await writeJson(`cards/${id}.json`, {
    card, guests, key: existing?.key ?? hashKey(proof as string), createdAt: existing?.createdAt ?? now, updatedAt: now, via: existing?.via ?? via,
  } satisfies Stored);
  return true;
}

/** Store an image and return a URL usable in <img src>. Names are random, so the URL is the capability. */
export async function saveImage(name: string, data: Uint8Array | Blob, contentType: string) {
  if (useBlob) {
    // one private store for everything; images are served through /api/file like in local dev
    await put(`img/${name}`, data instanceof Blob ? data : Buffer.from(data), { access: "private", contentType, addRandomSuffix: false });
  } else {
    const file = path.join(LOCAL, "img", name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data);
  }
  return `/api/file/${name}`;
}

/** Drop a stored image. Used when a sharper copy replaces a thumbnail of the same source. */
export async function deleteImage(name: string) {
  if (!/^[\w-]+\.\w+$/.test(name)) return;
  if (useBlob) await del(`img/${name}`).catch(() => {});
  else await unlink(path.join(LOCAL, "img", name)).catch(() => {});
}

export async function readImage(name: string): Promise<Uint8Array | null> {
  if (!/^[\w-]+\.\w+$/.test(name)) return null;
  if (useBlob) {
    const res = await get(`img/${name}`, { access: "private" });
    if (!res || res.statusCode !== 200) return null;
    return new Uint8Array(await new Response(res.stream).arrayBuffer());
  }
  try {
    return await readFile(path.join(LOCAL, "img", name));
  } catch {
    return null;
  }
}

/* ───────────── App ratings ─────────────
 * One file per rating. The number before "~" is the stars, so the summary is a single listing.
 * Someone in the app: ratings/<stars>~<random>.
 * The owner of a letter, through the API: ratings/<stars>~L<id>. One per letter; rating again
 * replaces it.
 * Only people's ratings back the public average (the home's aggregateRating, shown by search
 * engines). API ratings are kept apart: letters are free and keyless to create, so anyone could
 * mint letters and score them, and review data that isn't from real users risks a search penalty.
 */
const letterRatingName = /^ratings\/([1-5])~L([\w-]{6,32})$/;
const isLetterRating = (pathname: string, id: string) => letterRatingName.exec(pathname)?.[2] === id;

export async function saveRating(stars: number) {
  const pathname = `ratings/${stars}~${randomBytes(6).toString("hex")}`;
  const at = new Date().toISOString();
  if (useBlob) await put(pathname, at, { access: "private", contentType: "text/plain", addRandomSuffix: false });
  else {
    await mkdir(path.join(LOCAL, "ratings"), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), at);
  }
}

/** The letter owner's rating. Replaces any earlier one for this letter, so it counts once. */
export async function saveLetterRating(id: string, stars: number) {
  if (!/^[\w-]{6,32}$/.test(id) || stars < 1 || stars > 5 || stars % 1 !== 0) return;
  const old = (await listPaths("ratings/")).filter((p) => isLetterRating(p.pathname, id)).map((p) => p.pathname);
  await removePaths(old);
  const pathname = `ratings/${stars}~L${id}`;
  const at = new Date().toISOString();
  if (useBlob) await put(pathname, at, { access: "private", contentType: "text/plain", addRandomSuffix: false, allowOverwrite: true });
  else {
    await mkdir(path.join(LOCAL, "ratings"), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), at);
  }
}

export async function ratingSummary({ includeApi = false } = {}): Promise<{ count: number; average: number }> {
  const stars = (await listPaths("ratings/"))
    .filter((p) => includeApi || !letterRatingName.test(p.pathname))
    .map((p) => Number(p.pathname.slice("ratings/".length).split("~")[0])).filter((n) => n >= 1 && n <= 5);
  return { count: stars.length, average: stars.length ? stars.reduce((a, b) => a + b, 0) / stars.length : 0 };
}

/* ───────────── Working copies of accounts ─────────────
 * mine/<account>/<letter>~<random>. Never overwritten: the database says which one counts.
 */
const minePath = (account: string, rest = "") => `mine/${account}/${rest}`;

export async function saveCopy(account: string, letter: string, data: unknown): Promise<string> {
  const pathname = minePath(account, `${letter}~${randomBytes(9).toString("base64url")}`);
  await writeJson(pathname, data);
  return pathname;
}
export const readCopy = (pathname: string) => readJson(pathname);
export const dropCopies = (paths: string[]) => removePaths(paths);
/** Every copy of an account, also any left behind by a save that stopped halfway. */
export const copiesOf = async (account: string) => (await listPaths(minePath(account))).map((p) => p.pathname);
export const dropImages = (names: string[]) => removePaths(names.filter((n) => /^[\w-]+\.\w+$/.test(n)).map((n) => `img/${n}`));
