import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { nanoid } from "nanoid";
import { Card, PublicGuest, RSVP_ANSWERS, SHARED_LINK, type RsvpAnswer } from "./model";
import { names as listNames, read, remove as removePaths, take, update } from "./records.server";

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
/**
 * `key`: a hash. Empty once its owner turned off the edit links: then only their account opens it.
 * `blocked`: we took it down (scripts/reports.mjs). Nobody but its owner sees it.
 */
type Stored = {
  card: Card; key: string; createdAt: number; updatedAt: number; guests?: PublicGuest[]; via?: Via;
  /** Every picture this letter has used, so deleting it lets go of them all. Missing on letters from before this was kept. */
  pics?: string[];
  blocked?: true;
  /** Links its owner takes no more letters or notes from: guest ids, or SHARED_LINK. */
  closed?: string[];
};

export const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");

const readJson = (pathname: string) => read<unknown>(pathname).catch((e) => { if (e instanceof SyntaxError) return null; throw e; });
const listPaths = async (prefix: string) => (await listNames(prefix)).map((n) => ({ pathname: n.name, at: new Date(n.at) }));

export async function loadCard(id: string): Promise<Card | null> {
  return (await loadPublished(id))?.card ?? null;
}

/**
 * A published letter as one guest sees it: the card plus *only* that guest's name.
 * The guest list itself never leaves the server. `guestId`: the link is a guest's own, even if the host only
 * had their phone or email and no name.
 */
export async function loadPublished(id: string, guestId?: string): Promise<{ card: Card; guestName?: string; guestId?: string; updatedAt?: number; /** Its owner takes nothing more written through this link. */ closed: boolean } | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  const parsed = Card.safeParse(raw?.card);
  if (!raw || raw.blocked || !parsed.success) return null;
  const guest = guestId ? raw.guests?.find((g) => g.id === guestId) : undefined;
  return { card: parsed.data, guestName: guest?.name || undefined, guestId: guest?.id, updatedAt: raw.updatedAt, closed: !!raw.closed?.includes(guest?.id ?? SHARED_LINK) };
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

/* ───────────── What is left to do ─────────────
 * todo/<when, in ms>~<kind>~<what>: work that has to happen even if the request that asked for it stops halfway,
 * and what has to go later. lib/cleanup.server.ts does it, on a schedule and after some requests.
 */
export type Todo =
  | { kind: "letter"; id: string; pics: string[]; keep: string[] } // finish deleting it
  | { kind: "drop"; holder: string; name: string; copy?: { account: string; id: string } } // a picture that was replaced
  | { kind: "unused"; name: string }; // a picture that may never have been used
const DAY = 24 * 3600_000;
/** Pictures of drafts that only a browser has: how long without hearing from it. */
export const DRAFT_DAYS = 90;
const todoPath = (at: number, what: string) => `todo/${Math.round(at)}~${what}.json`;
async function later(at: number, what: string, todo: Todo) {
  const name = todoPath(at, what);
  await update<Todo>(name, () => todo);
  return name;
}
export const dueTodos = async (now = Date.now()) =>
  (await listNames("todo/")).map((n) => n.name).filter((n) => Number(n.slice("todo/".length).split("~")[0]) <= now).sort();

/* ───────────── Pictures ─────────────
 * The same picture can be in several letters: a duplicate, a letter an agent copied, or two letters that
 * link to the same remote picture. pics/<file>.json says who holds it (a published letter, or the copy saved in
 * an account), and the file goes with the last of them. A letter is added here before it is stored, so a picture
 * in use is always known to be. When it isn't certain that nobody uses a picture, it stays.
 */
type Pic = {
  letters: string[];
  /** From before this was kept: other letters may use it too. scripts/pictures.mjs finds out and clears this. */
  partial?: boolean;
  /** A draft in a browser, or an agent that asked for a copy, has it without holding it: not before this moment. */
  until?: number;
  /** The same, from before it had a date. */
  handed?: boolean;
  /** A letter that used it was deleted. */
  released?: boolean;
  /** When somebody last took it up. */
  at?: number;
};
const picRecord = (name: string) => `pics/${name}.json`;
const isPicName = (name: string) => /^[\w-]{1,80}\.\w{1,5}$/.test(name);

/** Pictures of ours anywhere in a letter, however their address is written. */
export function imagesOf(card: unknown): string[] {
  const names = new Set<string>();
  JSON.stringify(card ?? {}, (_k, v) => {
    if (typeof v === "string") for (const m of v.matchAll(/\/api\/file\/([\w-]+\.\w+)/g)) if (isPicName(m[1])) names.add(m[1]);
    return v;
  });
  return [...names];
}

const FRESH = 10 * 60_000;
/** Before storing a letter that shows them. */
export const holdImages = (holder: string, names: string[]) => Promise.all(names.map((name) =>
  update<Pic>(picRecord(name), (p) => {
    const at = Date.now();
    if (!p) return { letters: [holder], partial: true, at };
    if (!p.letters.includes(holder)) return { ...p, letters: [...p.letters, holder], until: undefined, handed: undefined, at };
    return at - (p.at ?? 0) < FRESH ? null : { ...p, at };
  })));

/** Somebody has these pictures in a draft of theirs: they stay for a while, whatever happens to the letters that use them. */
export async function handImages(names: string[], days = DRAFT_DAYS) {
  const until = (Math.floor(Date.now() / DAY) + 1 + days) * DAY;
  for (const name of names.filter(isPicName)) {
    const known = (await read<Pic>(picRecord(name))) || (await readImage(name));
    if (!known) continue;
    await update<Pic>(picRecord(name), (p) => (!p ? { letters: [], partial: true, until } : (p.until ?? 0) >= until ? null : { ...p, until, handed: undefined }));
    await later(until, `unused~${name}`, { kind: "unused", name });
  }
}

const unused = (p: Pic) => !p.letters.length && !p.partial && !p.handed && (p.until ?? 0) <= Date.now();

/** Remove a picture nobody uses. If a letter takes it up in the meantime, it goes back where it was. */
async function dropImage(name: string) {
  const data = await readImage(name);
  await removePaths([`img/${name}`]);
  if ((await take<Pic>(picRecord(name), unused)) || !data) return;
  if (await readJson(picRecord(name))) await writeImage(name, data, imageType(name), true);
}

/** Right away: its letter is deleted. */
export async function releaseImage(holder: string, name: string) {
  if (!(await read<Pic>(picRecord(name))) && !(await readImage(name))) return; // already gone
  const left = await update<Pic>(picRecord(name), (p) => (p ? { ...p, letters: p.letters.filter((l) => l !== holder), released: true } : { letters: [], partial: true, released: true }));
  if (left && unused(left)) await dropImage(name);
}

/**
 * A letter doesn't show these any more. They go a day later, if it still doesn't: in between, undoing brings them
 * back, and a save from another device that still shows them isn't left without them.
 */
export async function dropLater(holder: string, names: string[], copy?: { account: string; id: string }) {
  for (const name of names) await later((Math.floor(Date.now() / DAY * 24) + 25) * DAY / 24, `drop~${holder}~${name}`, { kind: "drop", holder, name, copy });
}

async function dropNow({ holder, name }: { holder: string; name: string }, shows: () => Promise<boolean>) {
  const p = await read<Pic>(picRecord(name));
  if (!p?.letters.includes(holder) || (await shows())) return;
  let again = false;
  const left = await update<Pic>(picRecord(name), (now) => {
    again = now?.at !== p.at; // taken up again this very moment
    return !now || again ? null : { ...now, letters: now.letters.filter((l) => l !== holder), released: true };
  });
  if (again) await dropLater(holder, [name]);
  else if (left && unused(left)) await dropImage(name);
}

/** Does one thing that was due. `copyShows`: whether the copy in an account shows a picture. */
export async function doTodo(path: string, copyShows: (copy: { account: string; id: string }, name: string) => Promise<boolean>) {
  const t = await read<Todo>(path);
  if (t?.kind === "letter") await finishDeleting(t.id, t.pics, t.keep);
  if (t?.kind === "drop") await dropNow(t, async () => (t.copy ? copyShows(t.copy, t.name) : imagesOf(((await readJson(`cards/${t.holder}.json`)) as Stored | null)?.card).includes(t.name)));
  if (t?.kind === "unused") {
    const p = await read<Pic>(picRecord(t.name));
    if (p && unused(p)) await dropImage(t.name);
  }
  await removePaths([path]);
}

/**
 * Once, after this goes live: write down which letters use each picture from before. Then the pictures of
 * letters deleted in between can go, later deletions take theirs with them, and what no letter uses goes after
 * DRAFT_DAYS. Safe to run again.
 */
export async function settlePictures(): Promise<{ letters: number; pictures: number; removed: number }> {
  const letters = (await listPaths("cards/")).map((p) => p.pathname).filter((p) => p.endsWith(".json"));
  for (const pathname of letters) {
    const id = pathname.slice("cards/".length, -".json".length);
    const raw = (await readJson(pathname)) as Stored | null;
    if (!raw) continue;
    const names = imagesOf(raw.card);
    await holdImages(id, names);
    // deleted while we were at it: it must not hold its pictures for ever
    if (!(await readJson(pathname))) for (const name of names) await releaseImage(id, name);
  }
  const all = (await listPaths("img/")).map((p) => p.pathname.slice("img/".length)).filter(isPicName);
  let removed = 0;
  for (const name of all) {
    const p = await update<Pic>(picRecord(name), (now) => (now && !now.partial && !now.handed ? null : { letters: [], ...now, partial: undefined, handed: undefined, ...(now?.handed ? { until: Date.now() + DRAFT_DAYS * DAY } : {}) }));
    if (!p) continue;
    if (p.released && unused(p)) { await dropImage(name); removed++; }
    else if (!p.letters.length) await handImages([name]);
  }
  return { letters: letters.length, pictures: all.length, removed };
}

/* ───────────── Deleting ───────────── */

/** What guests and the owner left about a letter (answers, letters, openings), and who was written to. */
async function removeTraces(id: string) {
  const answers = (await listPaths(`rsvp/${id}/`)).map((a) => a.pathname);
  const rating = (await listPaths("ratings/")).filter((p) => isLetterRating(p.pathname, id)).map((p) => p.pathname);
  const { replyPaths } = await import("./replies.server"); // it needs `exists` from here
  await removePaths([...answers, ...rating, `mail/sent/${id}.json`, ...(await replyPaths(id))]);
}
export const exists = async (id: string) => !!(await readJson(`cards/${id}.json`));

/** Every step can be done twice, so whoever comes after goes on from wherever this stopped. */
async function finishDeleting(id: string, pics: string[], keep: string[], ok: (now: Stored) => boolean = () => true): Promise<boolean> {
  const raw = await take<Stored>(`cards/${id}.json`, ok);
  if (!raw && (await exists(id))) return false;
  await removeTraces(id);
  if (keep.length) await handImages(keep);
  for (const name of new Set([...pics, ...(raw?.pics ?? []), ...imagesOf(raw?.card)])) await releaseImage(id, name);
  return true;
}

/**
 * Delete a published letter for good: the card, its guest list, its RSVP answers and the pictures no other
 * letter uses. Its id stays closed: nothing but a new letter creates one, and that always gets a new id.
 * If it stops halfway it is finished later, without anyone asking again.
 * `keep`: pictures of this letter that unpublished drafts of the same person still show.
 */
export async function deleteCard(id: string, proof: Proof, keep: string[] = []): Promise<boolean> {
  const was = await owned(id, proof);
  if (!was) return false;
  const pics = [...new Set([...(was.pics ?? []), ...imagesOf(was.card)])];
  const mine = keep.filter((n) => pics.includes(n));
  const todo = await later(Date.now() + 2 * 60_000, `letter~${id}`, { kind: "letter", id, pics, keep: mine });
  try {
    const done = await finishDeleting(id, pics, mine, (now) => opens(now, proof));
    await removePaths([todo]);
    return done;
  } catch (e) {
    if (await exists(id).catch(() => true)) throw e;
    console.error("a deletion goes on later", (e as Error)?.name);
    return true; // its link is closed already
  }
}

/* ───────────── RSVP answers ─────────────
 * One file per guest: rsvp/<letter>/<guest>~<answer>. The answer lives in the name, so the whole
 * log is a single listing (no reads, no read-modify-write races); answering again replaces it.
 * On the shared link: rsvp/<letter>/anon-<device>~<answer>~<name in base64url>. The device token is
 * random and stays between that browser and the store, so only they can change their answer.
 */
export type RsvpRecord = { /** Whose answer, for notes: not for anyone outside. */ who: string; guestId: string | null; name: string | null; answer: RsvpAnswer; at: string };
/** Enough for any real event; stops a shared link from being filled with made-up names. */
const MAX_SHARED = 500;

/** Someone on the shared link: the name they gave and their browser's own token. */
export type SharedGuest = { name?: string; device?: string };

/** Record an answer: for whom. Null when the shared link already holds as many as it takes. */
export async function saveRsvp(id: string, who: string | SharedGuest, answer: RsvpAnswer): Promise<string | null> {
  const shared = typeof who !== "string";
  const key = shared ? `anon-${who.device ?? randomBytes(5).toString("hex")}` : who;
  const prefix = `rsvp/${id}/${key}~`;
  const all = (await listPaths(`rsvp/${id}/`)).map((p) => p.pathname);
  const old = all.filter((p) => p.startsWith(prefix));
  if (shared && !old.length && all.filter((p) => p.startsWith(`rsvp/${id}/anon-`)).length >= MAX_SHARED) return null;
  const pathname = `${prefix}${answer}${shared && who.name ? `~${Buffer.from(who.name).toString("base64url")}` : ""}`;
  // the new answer is in before the old one goes, so a failure in between never loses it
  if (useBlob) await put(pathname, new Date().toISOString(), { access: "private", contentType: "text/plain", addRandomSuffix: false, allowOverwrite: true });
  else {
    await mkdir(path.join(LOCAL, `rsvp/${id}`), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), new Date().toISOString());
  }
  await removePaths(old.filter((p) => p !== pathname));
  if (!(await exists(id))) await removePaths([pathname]); // deleted while this was being saved
  return key;
}

export async function listRsvps(id: string): Promise<RsvpRecord[]> {
  // one per person, the latest, even if two of their answers crossed
  const latest = new Map<string, RsvpRecord>();
  const files = (await listPaths(`rsvp/${id}/`)).sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const { pathname, at } of files) {
    const [who, answer, name] = pathname.slice(`rsvp/${id}/`.length).split("~");
    if (!RSVP_ANSWERS.includes(answer as RsvpAnswer)) continue;
    latest.set(who, {
      who,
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
export const lockCard = (id: string) => update<Stored>(`cards/${id}.json`, (now) => (now && now.key !== "" ? { ...now, key: "" } : null));

/** Takes nothing more written through this link, or takes it again. */
export const closeLink = async (id: string, link: string, on: boolean) =>
  !!(await update<Stored>(`cards/${id}.json`, (now) => (now ? { ...now, closed: on ? [...new Set([...(now.closed ?? []), link])].slice(-2000) : now.closed?.filter((l) => l !== link) } : null)));
export const closedLinks = async (id: string) => ((await readJson(`cards/${id}.json`)) as Stored | null)?.closed ?? [];

/** We take a letter down, or put it back. Its owner can still see it, change it and delete it. */
export const blockCard = async (id: string, on: boolean) =>
  !!(await update<Stored>(`cards/${id}.json`, (now) => (now ? { ...now, blocked: on || undefined } : null)));
export const isBlocked = async (id: string) => !!((await readJson(`cards/${id}.json`)) as Stored | null)?.blocked;

/** Publish a new letter, always at a new id. */
export async function createCard(card: Card, guests: PublicGuest[] = [], via?: Via): Promise<{ id: string; key: string; updatedAt: number }> {
  const id = nanoid(10), key = nanoid(32), now = Date.now();
  const pics = imagesOf(card);
  await holdImages(id, pics);
  const made = await update<Stored>(`cards/${id}.json`, (was) => (was ? null : { card, guests, key: hashKey(key), createdAt: now, updatedAt: now, via, pics }));
  if (!made) throw new Error("id taken");
  return { id, key, updatedAt: now };
}

/**
 * Change a letter that exists, by its owner. It never creates one, so a deleted letter stays deleted.
 * `from`: only if it is still the version (updatedAt) this change was worked out from; "changed" if it isn't.
 */
export async function saveCard(id: string, card: Card, proof: Proof, guests: PublicGuest[] = [], from?: number): Promise<{ updatedAt: number } | "changed" | null> {
  const now = await owned(id, proof);
  if (!now) return null;
  if (from !== undefined && now.updatedAt !== from) return "changed";
  const pics = imagesOf(card);
  await holdImages(id, pics);
  let changed = false, shown: string[] = [];
  const saved = await update<Stored>(`cards/${id}.json`, (was) => {
    changed = false;
    if (!was || !opens(was, proof)) return null;
    shown = imagesOf(was.card);
    if (from !== undefined && was.updatedAt !== from) { changed = true; return null; }
    return {
      ...was, card, guests,
      updatedAt: Math.max(Date.now(), was.updatedAt + 1), // always later: it tells versions apart
      pics: [...new Set([...(was.pics ?? imagesOf(was.card)), ...pics])],
    };
  });
  const gone = saved ? shown.filter((n) => !pics.includes(n)) : pics.filter((n) => !(now.pics ?? imagesOf(now.card)).includes(n));
  await dropLater(id, gone).catch((e) => console.error("picture left behind", e));
  if (saved) return { updatedAt: saved.updatedAt };
  if (changed) return "changed";
  return null; // deleted, or its key turned off, meanwhile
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
  const at = (Math.floor(Date.now() / DAY) + 1 + DRAFT_DAYS) * DAY;
  await later(at, `unused~${name}`, { kind: "unused", name });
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

/* ───────────── Working copies of accounts ─────────────
 * mine/<account>/<letter>~<random>. Never overwritten: the database says which one counts.
 */
const minePath = (account: string, rest = "") => `mine/${account}/${rest}`;

export async function saveCopy(account: string, letter: string, data: unknown): Promise<string> {
  const pathname = minePath(account, `${letter}~${randomBytes(9).toString("base64url")}`);
  await update(pathname, (now) => (now ? null : data));
  return pathname;
}
export const readCopy = (pathname: string) => readJson(pathname);
export const dropCopies = (paths: string[]) => removePaths(paths);
/** Every copy of an account, also any left behind by a save that stopped halfway. */
export const copiesOf = async (account: string) => (await listPaths(minePath(account))).map((p) => p.pathname);
/** Who holds the pictures of a copy. It doesn't say whose it is. */
export const copyHolder = (account: string, letter: string) => `copy-${createHash("sha256").update(`${account}/${letter}`).digest("hex").slice(0, 24)}`;
