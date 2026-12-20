import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hasSecret, seal, unseal } from "./account/crypto.server";
import type { Marks } from "./email/secret.server";
import { SHARED_LINK, type Card, type Opened, type ReplyEntry, type ReplyInput, type ReplyLetter, type Side } from "./model";
import { names, read, take, update } from "./records.server";
import { paperOf, replyCard, type Paper } from "./reply";
import { closedLinks, exists } from "./store.server";

/**
 * Letters that answer a letter, notes beside an RSVP, and who opened it. One record per letter, changed with
 * compare-and-set, so its limits can't be passed by asking many times at once and deleting the letter takes all of
 * it in one go (store.server.ts, removeTraces).
 *
 * Who can do what. A link can be forwarded, so it only lets people write: it never says whether anyone replied. An
 * exchange belongs to the browser that started it, which keeps a random token; here there is only its hash. With the
 * token they read the owner's answer and go on. Somebody else on the same link starts another exchange and can't see
 * or change the first. The owner reads them all, and no guest ever does.
 *
 * Every word and name is encrypted, each for its own place. Without ACCOUNT_SECRET nothing is taken.
 */
type Sealed = { from: Side; at: number; s: string };
/** `by`, on the link for everybody: marks of the connection it came from and its network, never the address. */
type Thread = {
  g: string | null; key: string; letters: Sealed[]; by?: string[];
  /** Where the guest asked to hear back, sealed. Goes with the exchange. */
  ask?: string;
  /** When the guest was last emailed about an answer: one an hour at most. */
  told?: number;
  /** Keys that open it on any device, as hashes: from a notice, for one side. `w`: that side can write with it too. */
  keys?: { h: string; side: Side; w?: 1; at: number }[];
};
type Note = { at: number; s: string; by?: string[] };
type Book = { threads: Record<string, Thread>; notes: Record<string, Note>; day?: { d: string; n: number; /** Of those, through the link for everybody. */ s: number; /** By connection and by network, as keyed marks: which is which, not who. */ by?: Record<string, number> }; /** When the owner was last emailed. */ told?: number };

export const repliesOn = hasSecret;
const bookPath = (id: string) => `replies/${id}.json`;
const openedPath = (id: string) => `opened/${id}.json`;
const reportedPath = (id: string, thread: string) => `reported/${id}~${thread}.json`;
/** What goes with a letter. */
export const replyPaths = async (id: string) => [bookPath(id), openedPath(id), ...(await names("reported/")).map((n) => n.name).filter((n) => n.startsWith(`reported/${id}~`))];

/**
 * Plenty for real people, and an end for anyone else. The link for everybody can only use up its own part, so
 * whoever fills it doesn't keep out those who have a link of their own. One connection can't use up a day, nor the
 * link for everybody (`fromOne`), and an IPv6 network has twice that. What is full takes no more: nothing already there
 * is ever deleted to make room, because it may be a real guest's.
 */
export const LIMITS = { exchanges: 200, sharedExchanges: 150, perGuest: 5, letters: 400, perExchange: 20, perDay: 60, sharedPerDay: 40, fromOnePerDay: 15, fromNetPerDay: 30, fromOne: 60, fromNet: 120, notes: 600, sharedNotes: 450, notesPerGuest: 5, shared: 100_000 };
const HOUR = 3600_000;

const marks = (who: Marks) => [who.from, ...(who.net ? [who.net] : [])];
/** Whether this connection, or its network, already has its part of what came through the link for everybody. */
const hadEnough = (all: { by?: string[] }[], who: Marks) => {
  const of = (mark?: string) => (mark ? all.filter((x) => x.by?.includes(mark)).length : 0);
  return of(who.from) >= LIMITS.fromOne || of(who.net) >= LIMITS.fromNet;
};

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const TOKEN = /^[A-Za-z0-9_-]{32,64}$/;
const threadId = (token: string) => `r${sha(`thread:${token}`).slice(0, 20)}`;
export const THREAD = /^r[0-9a-f]{20}$/;

/**
 * A key that opens one exchange anywhere, made for one side when they're told of a letter. It goes in the fragment of
 * a link (`#k=…`), so it's in no server's address or log; here there is only its hash. The newest few are kept.
 */
export const READ_KEY = /^r[0-9a-f]{20}\.[A-Za-z0-9_-]{32}$/;
const KEYS = 6;

type Inside = { text: string; name: string; paper: Paper };
const where = (id: string, thread: string, n: number) => `reply/${id}/${thread}/${n}`;
const open = (id: string, thread: string, l: Sealed, n: number) => JSON.parse(unseal(l.s, where(id, thread, n))) as Inside;

const empty = (): Book => ({ threads: {}, notes: {} });
const lettersIn = (b: Book) => Object.values(b.threads).reduce((n, t) => n + t.letters.length, 0);
const today = () => new Date(Date.now()).toISOString().slice(0, 10);

/** The letter can go while something of it is being written: then that goes too. */
async function settled(id: string, path: string) {
  if (await exists(id)) return true;
  await take(path, () => true);
  return false;
}

/**
 * Its owner stopped one of the links this browser has used (`also`, as the browser says) and it comes now through the
 * one for everybody. Only the browser knows it: whoever clears it, or uses another, is a stranger there like any other.
 */
export const stoppedFor = async (id: string, guest?: string, also: string[] = []) =>
  !guest && also.length > 0 && (await closedLinks(id)).some((l) => also.includes(l));

export type Wrote = "ok" | "turn" | "full" | "gone" | "closed";
/**
 * `n`: how many letters the exchange had for whoever is writing. Sending the same one twice (a retry, a double tap)
 * keeps one. They write in turns, so nobody can pile them up.
 */
function add(id: string, thread: string, t: Thread, from: Side, n: number, letter: Inside): "again" | "turn" | "full" | Thread {
  const last = t.letters.at(-1);
  if (last?.from === from) return t.letters.length === n + 1 && open(id, thread, last, n).text === letter.text ? "again" : "turn";
  if (t.letters.length !== n) return "turn";
  if (n >= LIMITS.perExchange) return "full";
  return { ...t, letters: [...t.letters, { from, at: Date.now(), s: seal(JSON.stringify(letter), where(id, thread, n)) }] };
}

/**
 * A guest's letter. `guest`: whose personal link it came through, as the link says. `who`: the token of the browser that
 * began it, or a key that lets the guest write. `from`: marks of their connection. `tell`: it's time for an email to the owner.
 */
export async function saveReply(id: string, card: Card, guest: string | null, who: { token: string } | { readKey: string }, n: number, input: ReplyInput, from: Marks): Promise<{ result: Wrote; tell?: boolean; thread?: string }> {
  const byKey = "readKey" in who ? who.readKey : null;
  const thread = byKey ? byKey.slice(0, 21) : threadId((who as { token: string }).token), key = byKey ? "" : sha((who as { token: string }).token);
  const letter: Inside = { text: input.text, name: input.name, paper: paperOf(card, input.style, input.cover) };
  const stopped = await closedLinks(id);
  let result: Wrote = "ok", tell = false;
  await update<Book>(bookPath(id), (was) => {
    const b = was ?? empty(), mine = b.threads[thread];
    result = "ok"; tell = false;
    if (byKey ? !mine || !canWrite(mine, byKey, "guest") : mine && mine.key !== key) { result = "gone"; return null; }
    const next = add(id, thread, mine ?? { g: guest, key, letters: [], ...(guest ? {} : { by: marks(from) }) }, "guest", n, letter);
    if (next === "again") return null;
    if (typeof next === "string") { result = next; return null; }
    // the link it began with counts, not only the one it comes through now
    if (mine && stopped.includes(mine.g ?? SHARED_LINK)) { result = "closed"; return null; }
    const all = Object.values(b.threads), g = mine ? mine.g : guest, day = b.day?.d === today() ? b.day : { d: today(), n: 0, s: 0 };
    const sameLink = all.filter((t) => t.g === g).length;
    const sent = (mark?: string) => (mark && day.by?.[mark]) || 0;
    if (sent(from.from) >= LIMITS.fromOnePerDay || sent(from.net) >= LIMITS.fromNetPerDay || day.n >= LIMITS.perDay || (!g && day.s >= LIMITS.sharedPerDay) || lettersIn(b) >= LIMITS.letters
      || (!mine && (all.length >= LIMITS.exchanges || sameLink >= (g ? LIMITS.perGuest : LIMITS.sharedExchanges) || (!g && hadEnough(all, from))))) { result = "full"; return null; }
    tell = Date.now() - (b.told ?? 0) >= HOUR;
    return { ...b, threads: { ...b.threads, [thread]: next }, day: { ...day, n: day.n + 1, s: day.s + (g ? 0 : 1), by: { ...day.by, ...Object.fromEntries(marks(from).map((m) => [m, sent(m) + 1])) } }, ...(tell ? { told: Date.now() } : {}) };
  });
  if (result === "ok" && !(await settled(id, bookPath(id)))) return { result: "gone" };
  return { result, tell, thread };
}

/** The owner answers. Whoever calls this has checked that it is the owner. */
export async function saveAnswer(id: string, card: Card, thread: string, n: number, input: ReplyInput): Promise<Wrote> {
  const letter: Inside = { text: input.text, name: input.name, paper: paperOf(card, input.style, input.cover) };
  let result: Wrote = "ok";
  await update<Book>(bookPath(id), (b) => {
    const t = b?.threads[thread];
    result = "ok";
    if (!b || !t) { result = "gone"; return null; }
    const next = add(id, thread, t, "host", n, letter);
    if (next === "again") return null;
    if (typeof next === "string") { result = next; return null; }
    return { ...b, threads: { ...b.threads, [thread]: next } };
  });
  if (result === "ok" && !(await settled(id, bookPath(id)))) return "gone";
  return result;
}

const lettersOf = (id: string, thread: string, t: Thread): ReplyLetter[] =>
  t.letters.map((l, n) => { const { paper, ...words } = open(id, thread, l, n); return { from: l.from, at: l.at, card: replyCard(paper, words) }; });

/** An exchange, for the browser that started it. */
export async function readWithToken(id: string, token: string): Promise<{ thread: string; letters: ReplyLetter[] } | null> {
  const thread = threadId(token), t = (await read<Book>(bookPath(id)))?.threads[thread];
  return t && t.key === sha(token) ? { thread, letters: lettersOf(id, thread, t) } : null;
}

/* ───────────── Keys, and hearing back ───────────── */

const keyHash = (key: string) => sha(`readkey:${key}`);
const keyOf = (t: Thread, key: string, side?: Side) => { const h = keyHash(key); return t.keys?.find((k) => k.h === h && (!side || k.side === side)); };
const canWrite = (t: Thread, key: string, side: Side) => !!keyOf(t, key, side)?.w;

/** A new key for one side of an exchange, for the link in a notice. Null: it isn't there. */
export async function newKey(id: string, thread: string, side: Side, write = false): Promise<string | null> {
  const key = `${thread}.${randomBytes(24).toString("base64url")}`;
  let made = false;
  await update<Book>(bookPath(id), (b) => {
    const t = b?.threads[thread];
    made = !!t;
    if (!b || !t) return null;
    const keys = [...(t.keys ?? []), { h: keyHash(key), side, ...(write ? { w: 1 as const } : {}), at: Date.now() }].slice(-KEYS);
    return { ...b, threads: { ...b.threads, [thread]: { ...t, keys } } };
  });
  return made && (await settled(id, bookPath(id))) ? key : null;
}

/** An exchange, with a key from a notice: on any device. `me`: whose side it was made for. */
export async function readWithKey(id: string, key: string): Promise<{ thread: string; me: Side; write: boolean; guestId: string | null; letters: ReplyLetter[] } | null> {
  if (!READ_KEY.test(key)) return null;
  const thread = key.slice(0, 21), t = (await read<Book>(bookPath(id)))?.threads[thread], k = t && keyOf(t, key);
  return t && k ? { thread, me: k.side, write: !!k.w, guestId: t.g, letters: lettersOf(id, thread, t) } : null;
}

const askWhere = (id: string, thread: string) => `ask/${id}/${thread}`;
/** The guest leaves an address to hear back: with the token of the browser that wrote, or a key that writes. A new one replaces it. */
export async function askToHear(id: string, who: { token: string } | { readKey: string }, address: string): Promise<boolean> {
  const thread = "readKey" in who ? who.readKey.slice(0, 21) : threadId(who.token);
  let ok = false;
  await update<Book>(bookPath(id), (b) => {
    const t = b?.threads[thread];
    ok = !!t && ("readKey" in who ? canWrite(t, who.readKey, "guest") : t.key === sha(who.token));
    if (!b || !t || !ok) return null;
    return { ...b, threads: { ...b.threads, [thread]: { ...t, ask: seal(address, askWhere(id, thread)) } } };
  });
  return ok && settled(id, bookPath(id));
}

/** Where to tell the guest of an answer, if they asked, and whether it's time: one an hour for each exchange. Taking it counts. */
export async function guestTurn(id: string, thread: string): Promise<{ asked: string | null } | null> {
  let turn: { asked: string | null } | null = null;
  await update<Book>(bookPath(id), (b) => {
    const t = b?.threads[thread];
    turn = null;
    if (!b || !t || Date.now() - (t.told ?? 0) < HOUR) return null;
    turn = { asked: t.ask ? unseal(t.ask, askWhere(id, thread)) : null };
    return { ...b, threads: { ...b.threads, [thread]: { ...t, told: Date.now() } } };
  });
  return turn;
}
/** It couldn't go: the next answer tries again. */
export const untellGuest = (id: string, thread: string) => update<Book>(bookPath(id), (b) => {
  const t = b?.threads[thread];
  return b && t?.told ? { ...b, threads: { ...b.threads, [thread]: { ...t, told: undefined } } } : null;
});

/* ───────────── For the owner ───────────── */

/** Without opening anything: each exchange, when the guest last wrote and who wrote last. For "1 new letter". */
export async function replyStatus(id: string): Promise<{ id: string; at: number; last: Side }[]> {
  const b = await read<Book>(bookPath(id));
  return Object.entries(b?.threads ?? {}).flatMap(([thread, t]) => {
    const g = t.letters.findLast((l) => l.from === "guest");
    return g ? [{ id: thread, at: g.at, last: t.letters.at(-1)!.from }] : [];
  }).sort((a, b) => b.at - a.at);
}


export async function readThread(id: string, thread: string): Promise<{ guestId: string | null; letters: ReplyLetter[] } | null> {
  const t = (await read<Book>(bookPath(id)))?.threads[thread];
  return t ? { guestId: t.g, letters: lettersOf(id, thread, t) } : null;
}

export async function listReplies(id: string): Promise<ReplyEntry[]> {
  const b = await read<Book>(bookPath(id));
  return Object.entries(b?.threads ?? {}).map(([thread, t]) => {
    const n = t.letters.findLastIndex((l) => l.from === "guest"), { name, paper } = open(id, thread, t.letters[n], n);
    return { id: thread, guestId: t.g, name, at: t.letters[n].at, letters: t.letters.length, last: t.letters.at(-1)!.from, cover: replyCard(paper, { text: "", name }) };
  }).sort((a, b) => b.at - a.at);
}

/**
 * Everything written to them, as plain words (the API and MCP). `waiting`: whether the guest wrote last, so it's the
 * owner's turn. `only.waiting`: those alone; `only.since`: exchanges with a guest's letter after that time.
 */
export async function replyWords(id: string, only: { waiting?: boolean; since?: number } = {}) {
  const b = await read<Book>(bookPath(id));
  return Object.entries(b?.threads ?? {}).filter(([, t]) => (!only.waiting || t.letters.at(-1)?.from === "guest")
    && (only.since === undefined || t.letters.some((l) => l.from === "guest" && l.at > only.since!))).map(([thread, t]) => ({
    id: thread, guestId: t.g, waiting: t.letters.at(-1)?.from === "guest",
    letters: t.letters.map((l, n) => { const { name, text } = open(id, thread, l, n); return { from: l.from, name, text, at: new Date(l.at).toISOString() }; }),
  }));
}

export async function dropReply(id: string, thread: string): Promise<boolean> {
  let had = false;
  await update<Book>(bookPath(id), (b) => {
    had = !!b?.threads[thread];
    if (!b || !had) return null;
    const threads = { ...b.threads };
    delete threads[thread];
    return { ...b, threads };
  });
  await take(reportedPath(id, thread), () => true);
  return had;
}

/* ───────────── Reports ───────────── */

type Reported = { at: number; by: Side[]; /** We were told. */ told?: true };
/** Either side says that a letter in this exchange is abuse. scripts/reports.mjs lists them and can read and delete it. */
export async function reportReply(id: string, thread: string, by: Side) {
  if (!(await read<Book>(bookPath(id)))?.threads[thread]) return false;
  await update<Reported>(reportedPath(id, thread), (now) => ({ ...now, at: Date.now(), by: [...new Set([...(now?.by ?? []), by])] }));
  console.error(`reply: reported, letter ${id} ${thread}`);
  return settled(id, reportedPath(id, thread));
}
/** Takes the turn to write about it, once for each exchange. `untell`: it wasn't sent after all, so the next report tries again. */
export async function tellOf(id: string, thread: string): Promise<{ by: Side[]; untell: () => Promise<unknown> } | null> {
  const path = reportedPath(id, thread), mine = await update<Reported>(path, (r) => (!r || r.told ? null : { ...r, told: true }));
  return mine && { by: mine.by, untell: () => update<Reported>(path, (r) => (r ? { ...r, told: undefined } : null)) };
}
export const reportedReplies = async () => Promise.all((await names("reported/")).map(async ({ name }) => {
  const [letter, reply] = name.slice("reported/".length, -5).split("~"), r = await read<Reported>(name);
  return { letter, reply, by: r?.by ?? [], last: new Date(r?.at ?? 0).toISOString() };
}));
export async function sweepReported() {
  const old = Date.now() - 90 * 24 * HOUR;
  for (const { name, at } of await names("reported/")) if (at < old) await take<{ at: number }>(name, (r) => r.at < old);
}

/* ───────────── A note beside an RSVP ─────────────
 * Kept by guest and browser: on a forwarded link, what a second person writes doesn't replace what the first did.
 */
const noteKey = (who: string, device: string) => `${who}~${sha(`note:${device}`).slice(0, 16)}`;
/** Empty takes it away. False: there is no room for more. */
export async function saveNote(id: string, who: string, device: string, text: string, from: Marks): Promise<boolean> {
  const key = noteKey(who, device);
  let ok = true;
  await update<Book>(bookPath(id), (was) => {
    const b = was ?? empty(), notes = { ...b.notes };
    ok = true;
    if (!text) {
      if (!notes[key]) return null;
      delete notes[key];
      return { ...b, notes };
    }
    const all = Object.keys(notes);
    const shared = who.startsWith("anon-"), by = shared ? notes[key]?.by ?? marks(from) : undefined;
    if (!notes[key] && (all.length >= LIMITS.notes || (shared && all.filter((k) => k.startsWith("anon-")).length >= LIMITS.sharedNotes) || (shared && hadEnough(Object.values(notes), from)) || all.filter((k) => k.startsWith(`${who}~`)).length >= LIMITS.notesPerGuest)) { ok = false; return null; }
    return { ...b, notes: { ...notes, [key]: { at: Date.now(), s: seal(text, `note/${id}/${key}`), ...(by ? { by } : {}) } } };
  });
  await settled(id, bookPath(id));
  return ok;
}
/** The owner cleared the answers of the shared link: their notes go too. */
export const dropSharedNotes = (id: string) => update<Book>(bookPath(id), (b) => {
  if (!b || !Object.keys(b.notes).some((k) => k.startsWith("anon-"))) return null;
  return { ...b, notes: Object.fromEntries(Object.entries(b.notes).filter(([k]) => !k.startsWith("anon-"))) };
});
/** By who answered, as lib/store.server.ts knows them. Newest first. */
export async function listNotes(id: string): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const all = Object.entries((await read<Book>(bookPath(id)))?.notes ?? {}).sort(([, a], [, b]) => b.at - a.at);
  for (const [key, n] of all) { const who = key.slice(0, key.lastIndexOf("~")); out.set(who, [...(out.get(who) ?? []), unseal(n.s, `note/${id}/${key}`)]); }
  return out;
}

/* ───────────── Opened ─────────────
 * That it was opened and the hour, the first time. On the shared link, only how many: nothing tells one person there
 * from another, not even to us.
 */
export async function noteOpened(id: string, guest: string | null) {
  await update<Opened>(openedPath(id), (was) => {
    const o = was ?? { guests: {}, shared: 0 };
    if (!guest) return o.shared >= LIMITS.shared ? null : { ...o, shared: o.shared + 1 };
    const k = `g:${guest}`;
    return o.guests[k] ? null : { ...o, guests: { ...o.guests, [k]: new Date(Math.floor(Date.now() / HOUR) * HOUR).toISOString() } };
  });
  await settled(id, openedPath(id));
}
export async function listOpened(id: string, guests: { id: string }[]): Promise<Opened> {
  const o = await read<Opened>(openedPath(id));
  return { guests: Object.fromEntries(guests.flatMap((g) => { const at = o?.guests[`g:${g.id}`]; return at ? [[g.id, at]] : []; })), shared: o?.shared ?? 0 };
}
