import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { Card, forGuests, PublicGuest, RSVP_ANSWERS, type RsvpAnswer } from "./model";
import { picturesOf } from "./pictures";
import { take, update } from "./records.server";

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
type Stored = {
  card: Card; key: string; createdAt: number; updatedAt: number; guests?: PublicGuest[]; via?: Via;
  /** Every picture this letter has used, so deleting it lets go of them all. Missing on letters from before this was kept. */
  pics?: string[];
  /**
   * Set when a letter is created and kept by every later change. Missing on letters from before guests
   * answered on the letter itself: their hosts expect each answer as a message, so it still opens one.
   */
  replies?: "letter";
};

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

export async function loadCard(id: string): Promise<Card | null> {
  return (await loadPublished(id))?.card ?? null;
}

/**
 * A published letter as one guest sees it: the card plus *only* that guest's name.
 * The guest list itself never leaves the server, and neither do contacts the host typed but isn't using.
 */
export async function loadPublished(id: string, guestId?: string): Promise<{ card: Card; guestName?: string; updatedAt?: number; messagesHost: boolean } | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  const parsed = Card.safeParse(raw?.card);
  if (!raw || !parsed.success) return null;
  const guest = guestId ? raw.guests?.find((g) => g.id === guestId) : undefined;
  return { card: forGuests(parsed.data), guestName: guest?.name, updatedAt: raw.updatedAt, messagesHost: raw.replies !== "letter" };
}

const keyMatches = (raw: Stored, editKey: string) => !!editKey && timingSafeEqual(Buffer.from(raw.key), Buffer.from(hashKey(editKey)));

/** The stored letter, only for the holder of its edit key. */
async function owned(id: string, editKey: string): Promise<Stored | null> {
  if (!/^[\w-]{6,32}$/.test(id) || !editKey) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  return raw && keyMatches(raw, editKey) ? raw : null;
}

export async function loadCardForEdit(id: string, editKey: string): Promise<Card | null> {
  const raw = await owned(id, editKey);
  const parsed = Card.safeParse(raw?.card);
  return raw && parsed.success ? parsed.data : null;
}

/** When the letter last changed (cache key for rendered images). */
export async function letterVersion(id: string): Promise<number | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  return raw ? raw.updatedAt : null;
}

/* ───────────── Pictures ─────────────
 * The same picture can be in several letters: a duplicate, a letter an agent copied, or two letters that
 * link to the same remote picture. pics/<file>.json says which ones, and the file goes with the last of
 * them. A letter is added here before it is stored, so a picture in use is always known to be.
 * When it isn't certain that nobody uses a picture, it stays.
 */
type Pic = {
  /** Published letters that use it. */
  letters: string[];
  /** From before this was kept: other letters may use it too. scripts/pictures.mjs finds out and clears this. */
  partial?: boolean;
  /** Someone has its address without a published letter: a draft in a browser, or an agent that asked for a copy. */
  handed?: boolean;
  /** A letter that used it was deleted. */
  released?: boolean;
};
const picRecord = (name: string) => `pics/${name}.json`;
const isPicName = (name: string) => /^[\w-]{1,80}\.\w{1,5}$/.test(name);

const holdImages = (id: string, names: string[]) => Promise.all(names.map((name) =>
  update<Pic>(picRecord(name), (p) => (!p ? { letters: [id], partial: true } : p.letters.includes(id) ? null : { ...p, letters: [...p.letters, id] }))));

/** Keep a picture whatever happens to the letters that use it. */
export async function handImage(name: string) {
  if (isPicName(name)) await update<Pic>(picRecord(name), (p) => (!p ? { letters: [], partial: true, handed: true } : p.handed ? null : { ...p, handed: true }));
}

const unused = (p: Pic) => !p.letters.length && !p.partial && !p.handed;

/** Remove a picture nobody uses. If a letter takes it up in the meantime, it goes back where it was. */
async function dropImage(name: string) {
  const data = await readImage(name);
  await removePaths([`img/${name}`]);
  if ((await take<Pic>(picRecord(name), unused)) || !data) return;
  if (await readJson(picRecord(name))) await writeImage(name, data, imageType(name), true);
}

async function releaseImage(id: string, name: string) {
  const left = await update<Pic>(picRecord(name), (p) => (p ? { ...p, letters: p.letters.filter((l) => l !== id), released: true } : { letters: [], partial: true, released: true }));
  if (left && unused(left)) await dropImage(name);
}

/**
 * Once, after this goes live: write down which letters use each picture from before. Then the pictures of
 * letters deleted in between can go, and later deletions take theirs with them. Safe to run again.
 */
export async function settlePictures(): Promise<{ letters: number; pictures: number; removed: number }> {
  const letters = (await listPaths("cards/")).map((p) => p.pathname).filter((p) => p.endsWith(".json"));
  for (const pathname of letters) {
    const id = pathname.slice("cards/".length, -".json".length);
    const raw = (await readJson(pathname)) as Stored | null;
    if (!raw) continue;
    const names = picturesOf(raw.card);
    await holdImages(id, names);
    // deleted while we were at it: it must not hold its pictures for ever
    if (!(await readJson(pathname))) for (const name of names) await releaseImage(id, name);
  }
  const records = (await listPaths("pics/")).map((p) => p.pathname).filter((p) => p.endsWith(".json"));
  let removed = 0;
  for (const pathname of records) {
    const p = await update<Pic>(pathname, (now) => {
      if (!now?.partial) return null;
      const rest = { ...now };
      delete rest.partial;
      return rest;
    });
    if (p?.released && unused(p)) {
      await dropImage(pathname.slice("pics/".length, -".json".length));
      removed++;
    }
  }
  return { letters: letters.length, pictures: records.length, removed };
}

/* ───────────── Deleting ───────────── */

async function removePaths(paths: string[]) {
  if (!paths.length) return;
  if (useBlob) await del(paths);
  else await Promise.all(paths.map((p) => rm(path.join(LOCAL, p), { force: true })));
}

/** What guests and the owner left about a letter. */
async function removeTraces(id: string) {
  const answers = (await listPaths(`rsvp/${id}/`)).map((a) => a.pathname);
  const rating = (await listPaths("ratings/")).filter((p) => isLetterRating(p.pathname, id)).map((p) => p.pathname);
  await removePaths([...answers, ...rating]);
}

/**
 * Delete a published letter for good: the card, its guest list, its RSVP answers and the pictures no other
 * letter uses. Its id stays closed: nothing but a new letter creates one, and that always gets a new id.
 * `keep`: pictures of this letter that unpublished drafts of the same person still show.
 */
export async function deleteCard(id: string, editKey: string, keep: string[] = []): Promise<boolean> {
  if (!(await owned(id, editKey))) return false;
  await removeTraces(id); // first: if this fails, the key still works and deleting can be tried again
  const raw = await take<Stored>(`cards/${id}.json`, (now) => keyMatches(now, editKey));
  if (!raw) return false;
  await removeTraces(id).catch((e) => console.error("answers left behind", e)); // what arrived meanwhile
  // The letter is gone from here on. A picture that can't be dealt with stays.
  for (const name of new Set([...(raw.pics ?? []), ...picturesOf(raw.card)])) {
    try {
      if (keep.includes(name)) await handImage(name);
      await releaseImage(id, name);
    } catch (e) {
      console.error("picture left behind", e);
    }
  }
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
  // a file can go between listing the folder and looking at it
  const found = await Promise.all(files.map(async (f) => ({ pathname: `${prefix}${f}`, at: (await stat(path.join(dir, f)).catch(() => null))?.mtime })));
  return found.filter((f): f is { pathname: string; at: Date } => !!f.at);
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
  if (!(await readJson(`cards/${id}.json`))) await removePaths([pathname]); // deleted while this was being saved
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

/** Publish a new letter, always at a new id. */
export async function createCard(card: Card, guests: PublicGuest[] = [], via?: Via): Promise<{ id: string; key: string; updatedAt: number }> {
  const id = nanoid(10), key = nanoid(32), now = Date.now();
  const pics = picturesOf(card);
  await holdImages(id, pics);
  const made = await update<Stored>(`cards/${id}.json`, (was) => (was ? null : { card, guests, key: hashKey(key), createdAt: now, updatedAt: now, via, pics, replies: "letter" }));
  if (!made) throw new Error("id taken");
  return { id, key, updatedAt: now };
}

/**
 * Change a letter that exists, with its edit key. It never creates one, so a deleted letter stays deleted.
 * `from`: only if it is still the version (updatedAt) this change was worked out from; "changed" if it isn't.
 */
export async function saveCard(id: string, card: Card, editKey: string, guests: PublicGuest[] = [], from?: number): Promise<{ updatedAt: number } | "changed" | null> {
  const now = await owned(id, editKey);
  if (!now) return null;
  if (from !== undefined && now.updatedAt !== from) return "changed";
  const pics = picturesOf(card);
  await holdImages(id, pics);
  let changed = false;
  const saved = await update<Stored>(`cards/${id}.json`, (was) => {
    changed = false;
    if (!was || !keyMatches(was, editKey)) return null;
    if (from !== undefined && was.updatedAt !== from) { changed = true; return null; }
    return {
      ...was, card, guests,
      updatedAt: Math.max(Date.now(), was.updatedAt + 1), // always later: it tells versions apart
      pics: [...new Set([...(was.pics ?? picturesOf(was.card)), ...pics])],
    };
  });
  if (saved) return { updatedAt: saved.updatedAt };
  if (changed) return "changed"; // the pictures stay held: the caller tries again, and a doubt keeps them
  for (const name of pics) await releaseImage(id, name).catch((e) => console.error("picture left behind", e)); // deleted meanwhile
  return null;
}

const imageType = (name: string) => (name.endsWith(".jpg") ? "image/jpeg" : `image/${name.split(".").pop()}`);

async function writeImage(name: string, data: Uint8Array | Blob, contentType: string, overwrite = false) {
  if (useBlob) {
    // one private store for everything; images are served through /api/file like in local dev
    await put(`img/${name}`, data instanceof Blob ? data : Buffer.from(data), { access: "private", contentType, addRandomSuffix: false, allowOverwrite: overwrite });
  } else {
    const file = path.join(LOCAL, "img", name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data);
  }
}

/**
 * Store an image and return a URL usable in <img src>. Names are random, so the URL is the capability.
 * `replaces`: there is already a file with this name (a smaller copy of the same remote picture).
 */
export async function saveImage(name: string, data: Uint8Array | Blob, contentType: string, replaces = false) {
  await update<Pic>(picRecord(name), (p) => p ?? (replaces ? { letters: [], partial: true } : { letters: [] }));
  await writeImage(name, data, contentType, replaces);
  return `/api/file/${name}`;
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
  if (!(await readJson(`cards/${id}.json`))) await removePaths([pathname]); // deleted while this was being saved
}

export async function ratingSummary({ includeApi = false } = {}): Promise<{ count: number; average: number }> {
  const stars = (await listPaths("ratings/"))
    .filter((p) => includeApi || !letterRatingName.test(p.pathname))
    .map((p) => Number(p.pathname.slice("ratings/".length).split("~")[0])).filter((n) => n >= 1 && n <= 5);
  return { count: stars.length, average: stars.length ? stars.reduce((a, b) => a + b, 0) / stars.length : 0 };
}
