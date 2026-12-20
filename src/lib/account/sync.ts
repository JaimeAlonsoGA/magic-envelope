"use client";

import { nanoid } from "nanoid";
import { browserHeader } from "../browser-id";
import { allDrafts, getDraft, onDrafts, putDrafts } from "../drafts";
import { Card, type Draft } from "../model";
import { bookDirty, clearBook, getBook, onBook, putBook } from "../people";
import { bookDigest, mergeBooks, type BookData } from "../people-book";
import { activeTag, forgot, forgotten, getMe, setMe } from "./here";
import type { Saved, SaveError } from "./letters";
import { baseOf, contentOf, digest, merge, wrote } from "./merge";

/**
 * Keeps the drafts of this browser and those of the account the same. Everything is written here first and
 * works without a connection; what changed goes up shortly after, and what others changed comes down when the
 * page opens, when they come back to it, and before guests get an update. Loaded only for those who saved.
 */
export type SyncState = "saved" | "saving" | "offline" | "failed";
let state: SyncState = "saved";
const watchers = new Set<() => void>();
export const syncState = () => state;
export const onSync = (l: () => void) => { watchers.add(l); return () => { watchers.delete(l); }; };
const say = (s: SyncState) => { if (s !== state) { state = s; watchers.forEach((l) => l()); } };
/** Drafts that can't join because their link is in another account. */
let refused: string[] = [];
export const refusals = () => refused;

const mineIs = (tag: string) => (d: Draft) => d.saved?.as === tag;
const seen = new WeakMap<Draft, string>();
const digestOf = (d: Draft) => { let x = seen.get(d); if (!x) seen.set(d, (x = digest(contentOf(d)))); return x; };
const dirty = (d: Draft) => !!d.saved && (d.saved.v === 0 || digestOf(d) !== d.saved.digest);

class Stop extends Error { constructor(readonly why: "offline" | "out" | "failed") { super(why); } }

async function call(path: string, method: string, body?: object): Promise<{ status: number; data: unknown }> {
  if (!navigator.onLine) throw new Stop("offline");
  const text = body && JSON.stringify(body);
  // small enough, it goes out even if the page is closing
  const r = await fetch(`/api/account/${path}`, { method, cache: "no-store", headers: { "content-type": "application/json", ...browserHeader() }, body: text, keepalive: (text?.length ?? 0) < 30_000 })
    .catch(() => { throw new Stop(navigator.onLine ? "failed" : "offline"); });
  if (r.status === 401) throw new Stop("out");
  if (r.status === 429 || r.status >= 500) throw new Stop("failed");
  return { status: r.status, data: r.status === 204 ? null : await r.json().catch(() => null) };
}

/* ───────────── What arrives ───────────── */

/** Puts a letter of the account in its place here, together with whatever this device had changed. */
function arrive(tag: string, l: Saved) {
  if (!Card.safeParse(l.card).success || forgotten().some((g) => g.as === tag && g.id === l.id)) return;
  const { id, v, locked, ...theirs } = l;
  const saved = { as: tag, id, v, digest: digest(theirs), base: baseOf(theirs) };
  putDrafts((now) => {
    const d = now.find((x) => mineIs(tag)(x) && x.saved!.id === id) ?? now.find((x) => !x.saved && !!l.publishedId && x.publishedId === l.publishedId);
    if (!d) return [{ ...theirs, id: now.some((x) => x.id === id) ? nanoid(10) : id, locked: locked || undefined, saved } as Draft, ...now];
    const rest = { run: d.run, twin: d.twin, editKey: locked ? undefined : d.editKey, nextKey: locked ? undefined : d.nextKey, locked: locked || undefined };
    if (d.saved?.v && !dirty(d)) return now.map((x) => (x === d ? ({ ...rest, ...theirs, id: d.id, saved } as Draft) : x));
    const { letter, copy } = merge(d.saved?.base ?? null, contentOf(d), theirs);
    const original = { ...rest, ...letter, id: d.id, saved } as Draft;
    if (!copy) return now.map((x) => (x === d ? original : x));
    // whoever is writing goes on with their own words; anywhere else, the letter with the link stays in its place
    const typing = location.pathname === `/edit/${d.id}`, other = nanoid(10);
    const [mine, stays] = typing ? [d.id, other] : [other, d.id];
    const kept: Draft = {
      ...(copy.link ? { ...contentOf(d), editKey: d.editKey, run: d.run } : { card: d.card, updatedAt: d.updatedAt }),
      id: mine, copy: true, twin: stays, saved: { as: tag, id: nanoid(10), v: 0, digest: "", base: null },
    };
    return now.flatMap((x) => (x === d ? [{ ...original, ...(copy.link ? { editKey: undefined } : {}), id: stays, twin: mine }, kept] : [x]));
  });
}

/** Deleted from another device. If something was written here since, that stays, as a letter of its own. */
function leave(tag: string, id: string) {
  putDrafts((now) => now.flatMap((d) => {
    if (!mineIs(tag)(d) || d.saved!.id !== id) return [d];
    return wrote(contentOf(d), d.saved!.base) ? [{ ...unlinked(d), saved: { as: tag, id: nanoid(10), v: 0, digest: "", base: null } }] : [];
  }));
}
const unlinked = (d: Draft): Draft => ({ ...d, publishedId: undefined, editKey: undefined, nextKey: undefined, publishedAt: undefined, publishedCard: undefined, publishedGuests: undefined, rsvpNew: undefined, locked: undefined });

async function pull(tag: string) {
  for (let i = 0; i < 100; i++) {
    const known = Object.fromEntries(allDrafts().filter((d) => mineIs(tag)(d) && d.saved!.v).map((d) => [d.saved!.id, d.saved!.v]));
    const { data } = await call("sync", "POST", { known });
    const r = data as { letters: Saved[]; gone: string[]; more: boolean };
    if (activeTag() !== tag) return;
    r.letters.forEach((l) => arrive(tag, l));
    r.gone.forEach((id) => leave(tag, id));
    if (!r.more) return;
  }
}

/* ───────────── What leaves ───────────── */

async function push(tag: string, draftId: string): Promise<boolean> {
  for (let i = 0; i < 5; i++) {
    const d = getDraft(draftId);
    if (!d || !mineIs(tag)(d) || !dirty(d)) return true;
    const letter = contentOf(d), { id, v } = d.saved!;
    const { status, data } = await call(`letters/${id}`, "PUT", { base: v, letter, key: d.editKey ?? "" });
    if (activeTag() !== tag) return false;
    if (status === 200) {
      const r = data as { v: number; locked: boolean };
      const saved = { as: tag, id, v: r.v, digest: digest(letter), base: baseOf(letter) };
      putDrafts((now) => now.map((x) => (x.id === draftId && x.saved?.id === id ? { ...x, saved } : x)));
      continue; // they may have gone on writing
    }
    const r = data as { error: SaveError; letter?: Saved } | null;
    if (r?.error === "changed" && r.letter) {
      const l = r.letter;
      // the same link is already there as another letter: they are one, and if this device has both, this one lets go of it
      if (l.id !== id) putDrafts((now) => { const twice = now.some((x) => mineIs(tag)(x) && x.saved!.id === l.id); return now.map((x) => (x.id !== draftId ? x : twice ? { ...unlinked(x), copy: true } : { ...x, saved: undefined })); });
      arrive(tag, l);
    } else if (r?.error === "gone") leave(tag, id);
    else if (r?.error === "dead") putDrafts((now) => now.map((x) => (x.id === draftId ? unlinked(x) : x)));
    else if (r?.error === "other") {
      refused = [...new Set([...refused, draftId])];
      putDrafts((now) => now.map((x) => (x.id === draftId ? { ...x, saved: undefined } : x)));
      return true;
    } else return false;
  }
  return false;
}

async function round(down: boolean) {
  const tag = activeTag();
  if (!tag) return;
  for (const g of forgotten().filter((x) => x.as === tag)) {
    await call(`letters/${g.id}`, "DELETE", { keep: g.keep ?? [] });
    forgot(g);
  }
  if (down) await pull(tag);
  let ok = true;
  // merging can leave new ones behind, so look again until nothing is left
  for (let i = 0; i < 3; i++) {
    const left = allDrafts().filter((d) => mineIs(tag)(d) && dirty(d));
    if (!left.length) break;
    say("saving");
    for (const d of left) ok = (await push(tag, d.id)) && ok;
  }
  // the list of people never holds up the letters
  await people(tag, down).catch((e) => { if (e instanceof Stop && e.why === "out") throw e; });
  say(ok ? "saved" : "failed");
}

/* ───────────── Your people ───────────── */

/**
 * The list of people goes the same way as letters: what the account has comes down and is put together with what
 * is here, and the result goes up from the version it started from. A server without the list yet changes nothing.
 */
let peopleOff = false;
async function people(tag: string, down: boolean) {
  const mine = () => { const b = getBook(); return { people: b.people, gone: b.gone }; };
  const settle = (v: number, sent: BookData) => putBook((now) => ({ ...now, saved: { as: tag, v, digest: bookDigest(sent) } }));
  let base = getBook().saved?.as === tag ? getBook().saved!.v : 0;
  if (down || base === 0) {
    const { status, data } = await call("people", "GET");
    const r = data as { v: number; book: BookData; off?: boolean } | null;
    peopleOff = !!r?.off;
    if (status !== 200 || !r || r.off || activeTag() !== tag) return;
    if (r.v !== base) {
      const merged = mergeBooks(mine(), r.book);
      putBook((now) => ({ ...now, ...merged }));
      if (bookDigest(merged) === bookDigest(r.book)) return settle(r.v, r.book);
      putBook((now) => ({ ...now, saved: { as: tag, v: r.v, digest: "" } }));
      base = r.v;
    }
  }
  for (let i = 0; i < 4 && bookDirty(tag); i++) {
    const book = mine();
    const { status, data } = await call("people", "PUT", { base, book });
    if (activeTag() !== tag) return;
    if (status === 200) { settle((data as { v: number }).v, book); continue; }
    const r = data as { error?: string; v: number; book: BookData } | null;
    if (status !== 409 || r?.error !== "changed") return;
    putBook((now) => ({ ...now, ...mergeBooks(mine(), r.book), saved: { as: tag, v: r.v, digest: "" } }));
    base = r.v;
  }
}

/* ───────────── When ───────────── */

/** One round at a time, in this tab and in the others: they share the same drafts. */
let queue: Promise<unknown> = Promise.resolve();
function run(down: boolean): Promise<boolean> {
  const work = async () => {
    try {
      await (navigator.locks ? navigator.locks.request("me:sync", () => round(down)) : round(down));
      return true;
    } catch (e) {
      const why = e instanceof Stop ? e.why : "failed";
      if (why === "out") { const me = getMe(); if (me) setMe({ ...me, out: true }); say("saved"); } else say(why);
      return false;
    }
  };
  const next = queue.then(work, work);
  queue = next;
  return next;
}
/** Brings what's new and saves what's left. */
export const syncNow = () => run(true);

let timer: ReturnType<typeof setTimeout> | undefined;
const pending = (tag = activeTag()) => !!tag && (forgotten().some((g) => g.as === tag) || allDrafts().some((d) => mineIs(tag)(d) && dirty(d)) || (!peopleOff && bookDirty(tag)));
const soon = () => {
  if (!pending()) return;
  if (!navigator.onLine) { say("offline"); return; }
  say("saving");
  clearTimeout(timer);
  timer = setTimeout(() => void run(false), 1200);
};

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  onDrafts(soon);
  onBook(soon);
  addEventListener("online", () => void run(true));
  addEventListener("offline", () => { if (pending()) say("offline"); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void run(true);
    else if (pending()) { clearTimeout(timer); void run(false); } // closing the phone right after writing
  });
  // a failed round tries again by itself
  setInterval(() => { if (state === "failed" || (state === "offline" && navigator.onLine)) void run(true); }, 30_000);
  void run(true);
}

/**
 * Before guests get this letter: is it the last version there is? "changed": another device had changed it too,
 * and the host should look at it first.
 */
export async function freshen(draftId: string): Promise<"ok" | "changed"> {
  const twin = getDraft(draftId)?.twin;
  await run(true);
  const d = getDraft(draftId);
  return d && d.twin === twin ? "ok" : "changed";
}

/** These drafts go into the account. */
export async function join(ids: string[]) {
  const tag = activeTag();
  if (!tag) return;
  refused = [];
  putDrafts((now) => now.map((d) => (ids.includes(d.id) && d.saved?.as !== tag ? { ...d, saved: { as: tag, id: d.id, v: 0, digest: "", base: null } } : d)));
  await run(true);
}

/** Turns off a letter's edit links, here too. */
export async function lock(draftId: string): Promise<boolean> {
  if (!(await run(false))) return false;
  const d = getDraft(draftId), r = d?.saved?.v ? await call(`letters/${d.saved.id}/lock`, "POST").catch(() => null) : null;
  if (r?.status !== 200) return false;
  const { v } = r.data as { v: number };
  putDrafts((now) => now.map((x) => (x.id === draftId ? { ...x, editKey: undefined, locked: true, saved: { ...x.saved!, v } } : x)));
  return true;
}

/** Is everything of this account safely there? */
export const allSaved = (tag: string) => !pending(tag);
/** Takes this account's letters off this device. Only what is saved in it. */
export function clearDevice(tag: string) {
  putDrafts((now) => now.filter((d) => !mineIs(tag)(d)));
  clearBook(tag);
  for (const g of forgotten().filter((x) => x.as === tag)) forgot(g);
}
