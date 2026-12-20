import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { nanoid } from "nanoid";
import { Card, forGuests, PublicGuest, RSVP_ANSWERS, SHARED_LINK, type RsvpAnswer } from "./model";
import { picturesOf } from "./pictures";
import { objectSize, readObject, readObjectPart, storeKind, writeObject } from "./objects.server";
import { names as listNames, read, remove as removePaths, take, update } from "./records.server";

export { RSVP_ANSWERS, type RsvpAnswer };

/**
 * Storage for published cards and images.
 * - On Vercel: the Postgres of accounts, or a private Vercel Blob store while it has a token (objects.server.ts).
 *   Cards can hold phone numbers; images are served by /api/file under unguessable names.
 * - Without either (local dev): files under .data/ served by /api/file.
 */
const remote = storeKind() !== "files";
const LOCAL = path.join(process.cwd(), ".data");

/** `via`: where the letter was made (the web app, or the API / MCP an agent uses). Read by scripts/funnel.mjs. */
export type Via = "app" | "api";
/**
 * `key`: a hash. Empty once its owner turned off the edit links: then only their account opens it.
 * `was`: hashes of keys it had before its owner asked for a new one, so whoever comes with one is told so.
 * `blocked`: we took it down (scripts/reports.mjs). Nobody but its owner sees it.
 */
type Stored = {
  card: Card; key: string; was?: string[]; createdAt: number; updatedAt: number; guests?: PublicGuest[]; via?: Via;
  /** Every picture this letter has used, so deleting it lets go of them all. Missing on letters from before this was kept. */
  pics?: string[];
  blocked?: true;
  /** Links its owner takes no more letters or notes from: guest ids, or SHARED_LINK. */
  closed?: string[];
  /**
   * Set when a letter is created and kept by every later change. Missing on letters from before guests
   * answered on the letter itself: their hosts expect each answer as a message, so it still opens one.
   */
  replies?: "letter";
};

export const hashKey = (k: string) => createHash("sha256").update(k).digest("hex");

const readJson = (pathname: string) => read<unknown>(pathname).catch((e) => { if (e instanceof SyntaxError) return null; throw e; });
const listPaths = async (prefix: string) => (await listNames(prefix)).map((n) => ({ pathname: n.name, at: new Date(n.at) }));

export async function loadCard(id: string): Promise<Card | null> {
  return (await loadPublished(id))?.card ?? null;
}

/**
 * A published letter as one guest sees it: the card plus *only* that guest's name.
 * The guest list itself never leaves the server, and neither do contacts the host typed but isn't using. `guestId`: the link is a guest's own, even if the host only
 * had their phone or email and no name.
 */
export async function loadPublished(id: string, guestId?: string): Promise<{ card: Card; guestName?: string; guestId?: string; updatedAt?: number; /** Its owner takes nothing more written through this link. */ closed: boolean; messagesHost: boolean } | null> {
  if (!/^[\w-]{6,32}$/.test(id)) return null;
  const raw = (await readJson(`cards/${id}.json`)) as Stored | null;
  const parsed = Card.safeParse(raw?.card);
  if (!raw || raw.blocked || !parsed.success) return null;
  const guest = guestId ? raw.guests?.find((g) => g.id === guestId) : undefined;
  return { card: forGuests(parsed.data), guestName: guest?.name || undefined, guestId: guest?.id, updatedAt: raw.updatedAt, closed: !!raw.closed?.includes(guest?.id ?? SHARED_LINK), messagesHost: raw.replies !== "letter" };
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
  | { kind: "letter"; id: string; pics: string[]; keep: string[]; who?: string } // finish deleting it
  | { kind: "drop"; holder: string; name: string; copy?: { account: string; id: string } } // a picture that was replaced
  | { kind: "unused"; name: string }; // a picture that may never have been used
const DAY = 24 * 3600_000;
/** Pictures of drafts that only a browser has: how long without hearing from it. */
export const DRAFT_DAYS = 90;
/** Pictures an agent asked us to copy: time enough to put them in a letter. */
export const AGENT_DAYS = 7;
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
  /** The browser that uploaded it (a hash of its random id, see `browserOf`). */
  by?: string;
  /**
   * Browsers with a draft that shows it, and until when that counts. Each one is let go only by that same browser,
   * so nothing a stranger does with the picture takes it from somebody's draft.
   */
  holds?: Record<string, number>;
  /** Letters, and copies in accounts, that show it by right: whoever put it there had it. Missing: all of `letters`, if nobody uploaded it. */
  own?: string[];
  /** Browsers that may keep it in a draft, because they opened or saved one of `own`. By itself this doesn't keep it. */
  may?: string[];
  /** Somebody who gave no browser has it (an agent that asked for a copy): not before this moment. */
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

/** Which browser asks, as it is kept: what it sends is a random id of its own, which is never stored. */
export function browserOf(req: Request): string | undefined {
  const id = req.headers.get("x-browser") ?? "";
  return /^[\w-]{21}$/.test(id) ? createHash("sha256").update(`browser:${id}`).digest("hex").slice(0, 22) : undefined;
}
/** Without one browser's hold, and without the ones that ended. */
function without(holds: Pic["holds"], who?: string) {
  const left = Object.entries(holds ?? {}).filter(([b, until]) => b !== who && until > Date.now());
  return left.length ? Object.fromEntries(left) : undefined;
}

/*
 * Whoever sees a letter knows the address of its pictures, and can put them in a letter of their own. That keeps them
 * while that letter is there, and nothing else: to go on keeping one in a draft, they have to have had it.
 */
const byRight = (p: Pic, holder: string) => (p.own ?? (p.by ? [] : p.letters)).includes(holder);
const has = (p: Pic, who?: string) => !!who && (p.by === who || !!p.holds?.[who] || !!p.may?.includes(who));
const nobodys = (p: Pic) => !p.by && !p.letters.length && !p.holds && !p.may;

const FRESH = 10 * 60_000, MAX_HOLDS = 20;
const allow = (p: Pic, who?: string) => (who && p.by !== who && !p.may?.includes(who) ? [...(p.may ?? []), who].slice(-MAX_HOLDS) : p.may);
/**
 * Before storing a letter that shows them. `who`: the browser saving it. Its draft is this letter now, so its own
 * hold ends; anybody else's goes on. `brought`: pictures this same request copied from where they were.
 */
export const holdImages = (holder: string, names: string[], who?: string, brought: string[] = []) => Promise.all(names.map((name) =>
  update<Pic>(picRecord(name), (p) => {
    const at = Date.now();
    if (!p) return { letters: [holder], partial: true, own: [holder], may: allow({ letters: [] }, who), at };
    const right = !!p.partial || has(p, who) || brought.includes(name) || nobodys(p) || byRight(p, holder);
    if (p.letters.includes(holder) && at - (p.at ?? 0) < FRESH && !(who && p.holds?.[who]) && (!right || (byRight(p, holder) && allow(p, who) === p.may))) return null;
    const letters = [...new Set([...p.letters, holder])];
    return { ...p, letters, own: letters.filter((l) => (l === holder ? right : byRight(p, l))), holds: without(p.holds, who), ...(right ? { may: allow(p, who) } : {}), at };
  })));

/** This browser opened a letter with its key or its account: from now on it may keep its pictures in a draft. */
export const opened = (id: string, names: string[], who: string) => Promise.all(names.map(async (name) => {
  const can = (p: Pic | null): p is Pic => !!p && !has(p, who) && byRight(p, id);
  if (can(await read<Pic>(picRecord(name)))) await update<Pic>(picRecord(name), (p) => (can(p) ? { ...p, may: allow(p, who) } : null));
}));

/**
 * Somebody has these pictures in a draft of theirs: they stay for a while, whatever happens to the letters that use
 * them. `who`: their browser. `ok`: whether they may, from what is known of the picture.
 */
export async function handImages(names: string[], who?: string, days = DRAFT_DAYS, ok: (p: Pic) => boolean = () => true) {
  const until = (Math.floor(Date.now() / DAY) + 1 + days) * DAY;
  for (const name of new Set(names.filter(isPicName))) {
    const known = (await read<Pic>(picRecord(name))) || (await readImage(name));
    if (!known) continue;
    let yes = false;
    await update<Pic>(picRecord(name), (p) => {
      const now: Pic = p ?? { letters: [], partial: true };
      yes = ok(now);
      if (!yes) return null;
      if (who && (now.holds?.[who] || Object.keys(now.holds ?? {}).length < MAX_HOLDS)) return (now.holds?.[who] ?? 0) >= until ? null : { ...now, holds: { ...now.holds, [who]: until } };
      return (now.until ?? 0) >= until ? null : { ...now, until };
    });
    if (yes) await later(until, `unused~${name}`, { kind: "unused", name });
  }
}

/**
 * A browser says that its drafts still show these. Anybody can say so about any address they have seen, so it only
 * counts from whoever uploaded the picture, already had it or opened its letter as theirs, or when it isn't known to
 * be anybody's.
 */
export const keepImages = (names: string[], who?: string) =>
  handImages(names, who, DRAFT_DAYS, (p) => has(p, who) || nobodys(p));
/** The same, from whoever can open a letter (or copy) that shows them: if it did by right, they stay for their drafts. */
export const keepFrom = (holders: string[], names: string[], who?: string) =>
  handImages(names, who, DRAFT_DAYS, (p) => has(p, who) || nobodys(p) || holders.some((h) => byRight(p, h)));

/** "Delete everything": what this browser uploaded goes too, unless a letter or somebody else's draft has it. */
export async function forgetImages(names: string[], who: string) {
  for (const name of new Set(names.filter(isPicName))) {
    if ((await read<Pic>(picRecord(name)))?.by !== who) continue;
    const todo = await later(Date.now() + 2 * 60_000, `unused~${name}`, { kind: "unused", name }); // finished later if this stops halfway
    const left = await update<Pic>(picRecord(name), (p) => (p?.by === who ? { ...p, holds: without(p.holds, who), released: true } : null));
    if (left && unused(left)) await dropImage(name);
    await removePaths([todo]);
  }
}

const unused = (p: Pic) => !p.letters.length && !p.partial && !p.handed && Math.max(p.until ?? 0, ...Object.values(p.holds ?? {})) <= Date.now();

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
  if (t?.kind === "letter") await finishDeleting(t.id, t.pics, t.keep, t.who);
  if (t?.kind === "drop") await dropNow(t, async () => (t.copy ? copyShows(t.copy, t.name) : picturesOf(((await readJson(`cards/${t.holder}.json`)) as Stored | null)?.card).includes(t.name)));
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
    const names = picturesOf(raw.card);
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
  await removePaths([...answers, ...rating, `mail/sent/${id}.json`, `mail/letter-report/${id}.json`, ...(await replyPaths(id))]);
}
export const exists = async (id: string) => !!(await readJson(`cards/${id}.json`));

/** Every step can be done twice, so whoever comes after goes on from wherever this stopped. */
async function finishDeleting(id: string, pics: string[], keep: string[], who?: string, ok: (now: Stored) => boolean = () => true): Promise<boolean> {
  const raw = await take<Stored>(`cards/${id}.json`, ok);
  if (!raw && (await exists(id))) return false;
  await removeTraces(id);
  if (keep.length) await keepFrom([id], keep, who);
  for (const name of new Set([...pics, ...(raw?.pics ?? []), ...picturesOf(raw?.card)])) await releaseImage(id, name);
  return true;
}

/**
 * Delete a published letter for good: the card, its guest list, its RSVP answers and the pictures no other
 * letter uses. Its id stays closed: nothing but a new letter creates one, and that always gets a new id.
 * If it stops halfway it is finished later, without anyone asking again.
 * `keep`: pictures of this letter that unpublished drafts of the same person still show, in the browser `who`.
 */
export async function deleteCard(id: string, proof: Proof, keep: string[] = [], who?: string): Promise<boolean> {
  const was = await owned(id, proof);
  if (!was) return false;
  const pics = [...new Set([...(was.pics ?? []), ...picturesOf(was.card)])];
  const mine = keep.filter((n) => pics.includes(n));
  const todo = await later(Date.now() + 2 * 60_000, `letter~${id}`, { kind: "letter", id, pics, keep: mine, who });
  try {
    const done = await finishDeleting(id, pics, mine, who, (now) => opens(now, proof));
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
 * random and stays between that browser and the store, so only they can change their answer. The last
 * ~<mark>s say which answers came from the same connection, and from the same IPv6 network, without saying which.
 */
export type RsvpRecord = { /** Whose answer, for notes: not for anyone outside. */ who: string; guestId: string | null; name: string | null; answer: RsvpAnswer; at: string };
/**
 * The shared link. One connection can leave as many as a big event behind one wifi needs, and one IPv6 network twice
 * that; then no more, so whoever fills it with made-up names uses up their own part. At MAX_SHARED it's full: a new
 * one is turned away, because any answer already there may be a real guest's. The host is told (`isFull`) and can
 * clear them or send each guest their own link, which always works.
 */
const MAX_SHARED = 5000, MAX_FROM_ONE = 500, MAX_FROM_NET = 1000;
/** Arriving together, the last few can turn each other away: near the limit is full too. */
export const isFull = (shared: number) => shared >= MAX_SHARED - 25;

/** Someone on the shared link: the name they gave, their browser's own token, and marks of their connection and its network. */
export type SharedGuest = { name?: string; device?: string; from?: string; net?: string };

const isShared = (id: string) => (pathname: string) => pathname.startsWith(`rsvp/${id}/anon-`);

/** How close the shared link is to a limit, without counting `me`: 1 or more, there's no room. */
function crowd(id: string, all: string[], me: string, who: SharedGuest): number {
  const people = new Map(all.filter(isShared(id)).map((p) => [p.split("~")[0], p.split("~")])); // once each, even if they are changing their answer
  people.delete(me);
  const from = (part: number, mark?: string) => (mark ? [...people.values()].filter((p) => p[part] === mark).length : 0);
  return Math.max(people.size / MAX_SHARED, from(3, who.from) / MAX_FROM_ONE, from(4, who.net) / MAX_FROM_NET);
}

/** Record an answer: for whom. Null when the shared link, or this connection's part of it, is full: nothing is recorded, and nobody else's goes. */
export async function saveRsvp(id: string, who: string | SharedGuest, answer: RsvpAnswer): Promise<string | null> {
  const shared = typeof who !== "string";
  const key = shared ? `anon-${who.device ?? randomBytes(5).toString("hex")}` : who;
  const me = `rsvp/${id}/${key}`, there = async () => (await listPaths(`rsvp/${id}/`)).map((p) => p.pathname);
  const all = await there(), old = all.filter((p) => p.startsWith(`${me}~`));
  const near = shared && !old.length ? crowd(id, all, me, who) : 0;
  if (near >= 1) return null;
  const pathname = [`${me}~${answer}`, ...(shared && (who.name || who.from) ? [Buffer.from(who.name ?? "").toString("base64url")] : []), ...(shared && who.from ? [who.from, ...(who.net ? [who.net] : [])] : [])].join("~");
  // the new answer is in before the old one goes, so a failure in between never loses it
  if (remote) await writeObject(pathname, new Date().toISOString(), { type: "text/plain", overwrite: true });
  else {
    await mkdir(path.join(LOCAL, `rsvp/${id}`), { recursive: true });
    await writeFile(path.join(LOCAL, pathname), new Date().toISOString());
  }
  // Many at once can all have seen room: each looks again with its own in, and leaves if it's one too many. Whoever
  // looks last sees everyone who stayed, so they never add up to more.
  if (near > 0.5 && crowd(id, await there(), me, who as SharedGuest) >= 1) {
    await removePaths([pathname]);
    return null;
  }
  await removePaths(old.filter((p) => p !== pathname));
  if (!(await exists(id))) await removePaths([pathname]); // deleted while this was being saved
  return key;
}

/** Takes away every answer left on the shared link. The ones from each guest's own link stay. */
export async function clearShared(id: string, proof: Proof): Promise<number | null> {
  if (!(await owned(id, proof))) return null;
  const gone = (await listPaths(`rsvp/${id}/`)).map((p) => p.pathname).filter(isShared(id));
  await removePaths(gone);
  await (await import("./replies.server")).dropSharedNotes(id); // what was written beside them
  return gone.length;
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
/** A key as we make them, or as a caller may choose it. */
export const isNewKey = (key: string) => /^[\w-]{32,64}$/.test(key);
/**
 * A new edit key for whoever can open the letter now. The one it had stops working; guests' links don't change. It
 * never turns edit links back on. Asking again with the same new key is fine: that is how a lost answer is retried.
 */
export async function renewKey(id: string, proof: Proof, next = nanoid(32)): Promise<{ key: string; fresh: boolean } | null> {
  if (!/^[\w-]{6,32}$/.test(id) || !proof || !isNewKey(next)) return null;
  const to = hashKey(next);
  let done = false, fresh = false;
  await update<Stored>(`cards/${id}.json`, (now) => {
    done = fresh = false;
    if (!now || !now.key) return null;
    if (now.key === to && (proof === OWNER || now.was?.includes(hashKey(proof)) || proof === next)) { done = true; return null; }
    if (!opens(now, proof) || now.was?.includes(to)) return null;
    done = fresh = true;
    return { ...now, key: to, was: [now.key, ...(now.was ?? [])].slice(0, 50) };
  });
  return done ? { key: next, fresh } : null;
}
/** It turned out that it couldn't be changed: the one from before works again, if nothing came after. */
export const unrenewKey = (id: string, made: string) => update<Stored>(`cards/${id}.json`, (now) =>
  (now?.key === hashKey(made) && now.was?.length ? { ...now, key: now.was[0], was: now.was.slice(1) } : null));
/** This key opened the letter until somebody asked for a new one. */
export async function wasKey(id: string, key: string): Promise<boolean> {
  if (!/^[\w-]{6,32}$/.test(id) || !key) return false;
  return !!((await readJson(`cards/${id}.json`)) as Stored | null)?.was?.includes(hashKey(key));
}

/** We take a letter down, or put it back. Its owner can still see it, change it and delete it. */
export const blockCard = async (id: string, on: boolean) =>
  !!(await update<Stored>(`cards/${id}.json`, (now) => (now ? { ...now, blocked: on || undefined } : null)));
export const isBlocked = async (id: string) => !!((await readJson(`cards/${id}.json`)) as Stored | null)?.blocked;

/** Publish a new letter, always at a new id. */
export async function createCard(card: Card, guests: PublicGuest[] = [], via?: Via, who?: string, brought?: string[]): Promise<{ id: string; key: string; updatedAt: number }> {
  const id = nanoid(10), key = nanoid(32), now = Date.now();
  const pics = picturesOf(card);
  await holdImages(id, pics, who, brought);
  const made = await update<Stored>(`cards/${id}.json`, (was) => (was ? null : { card, guests, key: hashKey(key), createdAt: now, updatedAt: now, via, pics, replies: "letter" }));
  if (!made) throw new Error("id taken");
  return { id, key, updatedAt: now };
}

/**
 * Change a letter that exists, by its owner. It never creates one, so a deleted letter stays deleted.
 * `from`: only if it is still the version (updatedAt) this change was worked out from; "changed" if it isn't.
 * `keep`: pictures that other drafts in the browser `who` show. If this letter stops showing one, it stays for them.
 */
export async function saveCard(id: string, card: Card, proof: Proof, guests: PublicGuest[] = [], { from, keep = [], who, brought }: { from?: number; keep?: string[]; who?: string; brought?: string[] } = {}): Promise<{ updatedAt: number } | "changed" | null> {
  const now = await owned(id, proof);
  if (!now) return null;
  if (from !== undefined && now.updatedAt !== from) return "changed";
  const pics = picturesOf(card);
  await holdImages(id, pics, who, brought);
  let changed = false, shown: string[] = [];
  const saved = await update<Stored>(`cards/${id}.json`, (was) => {
    changed = false;
    if (!was || !opens(was, proof)) return null;
    shown = picturesOf(was.card);
    if (from !== undefined && was.updatedAt !== from) { changed = true; return null; }
    return {
      ...was, card, guests,
      updatedAt: Math.max(Date.now(), was.updatedAt + 1), // always later: it tells versions apart
      pics: [...new Set([...(was.pics ?? picturesOf(was.card)), ...pics])],
    };
  });
  const gone = saved ? shown.filter((n) => !pics.includes(n)) : pics.filter((n) => !(now.pics ?? picturesOf(now.card)).includes(n));
  if (saved) await keepFrom([id], gone.filter((n) => keep.includes(n)), who).catch((e) => console.error("picture not kept", e));
  await dropLater(id, gone).catch((e) => console.error("picture left behind", e));
  if (saved) return { updatedAt: saved.updatedAt };
  if (changed) return "changed";
  return null; // deleted, or its key turned off, meanwhile
}

const VIDEO_TYPE: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };
const imageType = (name: string) => (name.endsWith(".jpg") ? "image/jpeg" : VIDEO_TYPE[name.split(".").pop()!] ?? `image/${name.split(".").pop()}`);

async function writeImage(name: string, data: Uint8Array | Blob, contentType: string, overwrite = false) {
  if (remote) {
    // one private store for everything; images are served through /api/file like in local dev
    await writeObject(`img/${name}`, data, { type: contentType, overwrite });
  } else {
    const file = path.join(LOCAL, "img", name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data);
  }
}

/**
 * Store an image and return a URL usable in <img src>. Names are random, so the URL is the capability.
 * `replaces`: there is already a file with this name (a smaller copy of the same remote picture).
 * `by`: the browser that uploads it.
 */
export async function saveImage(name: string, data: Uint8Array | Blob, contentType: string, { replaces = false, by }: { replaces?: boolean; by?: string } = {}) {
  await update<Pic>(picRecord(name), (p) => p ?? (replaces ? { letters: [], partial: true } : { letters: [], by }));
  const at = (Math.floor(Date.now() / DAY) + 1 + DRAFT_DAYS) * DAY;
  await later(at, `unused~${name}`, { kind: "unused", name });
  await writeImage(name, data, contentType, replaces);
  return `/api/file/${name}`;
}

export async function readImage(name: string): Promise<Uint8Array | null> {
  if (!/^[\w-]+\.\w+$/.test(name)) return null;
  if (remote) {
    return (await readObject(`img/${name}`))?.bytes ?? null;
  }
  try {
    return await readFile(path.join(LOCAL, "img", name));
  } catch {
    return null;
  }
}

/**
 * Some bytes of a picture or video, for a request of a byte range. `pick` is told its size and says which bytes it
 * wants, first and last, or null for none. In the database only those are read.
 */
export async function readImagePart(name: string, pick: (size: number) => [number, number] | null): Promise<{ size: number; bytes: Uint8Array | null } | null> {
  if (!/^[\w-]+\.\w+$/.test(name)) return null;
  if (storeKind() === "db") {
    const size = await objectSize(`img/${name}`);
    if (size === null) return null;
    const want = pick(size);
    return { size, bytes: want && ((await readObjectPart(`img/${name}`, want[0], want[1] - want[0] + 1)) ?? new Uint8Array()) };
  }
  const all = await readImage(name);
  if (!all) return null;
  const want = pick(all.byteLength);
  return { size: all.byteLength, bytes: want && all.slice(want[0], want[1] + 1) };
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
  if (remote) await writeObject(pathname, at, { type: "text/plain" });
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
  if (remote) await writeObject(pathname, at, { type: "text/plain", overwrite: true });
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
