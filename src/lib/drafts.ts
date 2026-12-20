"use client";

import { nanoid } from "nanoid";
import { useCallback, useSyncExternalStore } from "react";
import { activeTag, forget } from "./account/here";
import { browserHeader } from "./browser-id";
import { rsvpContact } from "./blocks";
import { fingerprint, namesOf } from "./changes";
import { Closure } from "./closure/model";
import { guessLang } from "./i18n";
import { Card, LANGS, type Draft, type Lang, type PublicGuest } from "./model";

/* Drafts live in localStorage: no account needed, and with one they still do (lib/account/sync.ts keeps both the same). Changes in other tabs are picked up via the storage event. */

const KEY = "me:drafts";
const LANG_KEY = "me:lang";
/**
 * What closes each draft's envelope, once more. A page from before closures (left open in another tab, or after going
 * back a version) saves every draft without them: the next page that knows them puts them back.
 */
const CLOSURES_KEY = "me:closures";
type Closures = Record<string, { closure: Card["closure"]; seal: string }>;
const sealOf = (c: Card) => `${c.seal}/${c.sealShape}`; // changed there: that newer choice stands
const closures = (): Closures => { try { return JSON.parse(localStorage.getItem(CLOSURES_KEY) ?? "{}") as Closures; } catch { return {}; } };
function reclose(id: string, card: Card, kept: Closures): Card {
  const k = kept[id], closure = !card.closure && k?.seal === sealOf(card) ? Closure.safeParse(k.closure) : null;
  return closure?.success ? { ...card, closure: closure.data } : card;
}

const listeners = new Set<() => void>();
let cache: Draft[] | null = null;
let lost = false; // the last change is only in this page: the browser had no room for it
let broken: unknown[] = []; // drafts that fail validation are kept untouched, never silently dropped

const emit = () => listeners.forEach((l) => l());

/**
 * A draft from before guests could answer without a contact. This copy is the host's working version, so
 * its RSVP turns on here; what is already published stays as it was sent (and shows as not updated yet).
 */
function adopt(d: Draft): Draft {
  if (!d.card.blocks.some((b) => b.type === "rsvp" && !b.collect)) return d;
  const inSync = !!d.publishedId && !d.publishedCard && !!d.publishedAt && d.updatedAt <= d.publishedAt;
  return {
    ...d,
    ...(inSync ? { publishedCard: fingerprint(d.card), publishedGuests: namesOf(d.guests) } : {}),
    ...(d.publishedId && d.card.blocks.some((b) => b.type === "rsvp" && !b.collect && b.interactive && !rsvpContact(b)) ? { rsvpNew: true } : {}),
    card: { ...d.card, blocks: d.card.blocks.map((b) => (b.type === "rsvp" ? { ...b, collect: true } : b)) },
  };
}

/** Told of every change, in this tab or another. */
export const onDrafts = (l: () => void) => subscribe(l);

/** Everything on this device, as it is right now. */
export const allDrafts = () => read();
/** Changes the whole list at once. */
export const putDrafts = (change: (now: Draft[]) => Draft[]) => write(change(read()));

/** Would everything still be here after leaving the page? */
export const draftsKept = () => !lost;

function read(): Draft[] {
  if (cache) return cache;
  cache = [];
  broken = [];
  const kept = closures();
  try {
    for (const raw of JSON.parse(localStorage.getItem(KEY) ?? "[]") as Draft[]) {
      const card = Card.safeParse(raw?.card);
      if (card.success) cache.push(adopt({ ...raw, card: reclose(raw.id, card.data, kept) }));
      else broken.push(raw);
    }
  } catch {}
  return cache;
}

function write(next: Draft[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify([...next, ...broken]));
    localStorage.setItem(CLOSURES_KEY, JSON.stringify(Object.fromEntries(next.flatMap((d) => (d.card.closure ? [[d.id, { closure: d.card.closure, seal: sealOf(d.card) }]] : [])))));
    lost = false;
  } catch {
    lost = true;
    /* quota or private mode: keep the in-memory copy */
  }
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!asked) { asked = true; setTimeout(keepPictures, 3000); }
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    l();
  };
  addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    removeEventListener("storage", onStorage);
  };
}

/** The draft as it is right now (for work that outlives a render, like publishing). */
export const getDraft = (id: string) => read().find((d) => d.id === id);

/** Change a draft from outside a component's render. */
export const patchDraft = (id: string, patch: Partial<Omit<Draft, "id">>, touch = true) =>
  write(read().map((d) => (d.id === id ? { ...d, ...patch, ...(touch ? { updatedAt: Date.now() } : {}) } : d)));

const EMPTY: Draft[] = [];
export const useDrafts = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export function useDraft(id: string) {
  const draft = useDrafts().find((d) => d.id === id);
  const save = useCallback(
    (patch: Partial<Omit<Draft, "id">>, touch = true) => patchDraft(id, patch, touch),
    [id],
  );
  return [draft, save] as const;
}

export function createDraft(card: Card, extra?: Partial<Draft>) {
  const id = nanoid(10), as = activeTag();
  // made while signed in: it's saved like the rest
  write([{ id, card, updatedAt: Date.now(), ...(as ? { saved: { as, id, v: 0, digest: "", base: null } } : {}), ...extra }, ...read()]);
  return id;
}

/** Copy of a draft, unpublished (e.g. "same party, next year"). */
export const duplicateDraft = (id: string) => {
  const src = read().find((d) => d.id === id);
  if (!src) return null;
  const copy = createDraft(structuredClone(src.card));
  void sayKept(pictures(src.card)); // now: the letter it comes from may be deleted from another device
  return copy;
};

/** The guest the editor and "View as guest" show the letter for: the first on the list. */
export const exampleGuest = (d: Draft) => (d.guests ?? []).find((g) => g.name.trim());

const pictures = (of: unknown) => [...(JSON.stringify(of) ?? "").matchAll(/\/api\/file\/([\w-]+\.\w+)/g)].map((m) => m[1]);

/** The pictures the drafts on this device show: all of them, or some. */
export const picturesHere = (which: (d: Draft) => boolean = () => true) => new Set(pictures([...read().filter(which).flatMap((x) => [x.card, x.spare]), ...broken]));

const sayKept = async (names: string[]) => !names.length || !!(await fetch("/api/pictures", {
  method: "POST", keepalive: true, headers: { "content-type": "application/json", ...browserHeader() }, body: JSON.stringify({ names: [...new Set(names)].slice(0, 200) }),
}).catch(() => null))?.ok;

const KEPT_KEY = "me:pictures", WEEK = 7 * 24 * 3600_000;
/**
 * Pictures no letter uses are cleared after a while, and the server can't see the drafts that are only here: once a
 * week this browser says which pictures they have.
 */
function keepPictures() {
  try {
    if (Date.now() - Number(localStorage.getItem(KEPT_KEY) ?? 0) < WEEK) return;
    // and what each draft keeps aside (Draft.spare), published or not: switching back to it finds it there
    const names = [...new Set(pictures([...read().filter((d) => !d.publishedId && !d.saved).map((d) => d.card), ...read().map((d) => d.spare), ...broken]))].slice(0, 200);
    if (!names.length) return;
    void sayKept(names).then((ok) => { if (ok) localStorage.setItem(KEPT_KEY, String(Date.now())); }).catch(() => {});
  } catch {}
}
let asked = false;

/** Delete a letter here; a published one is also taken down (its links stop working). */
export function deleteDraft(id: string) {
  const d = read().find((x) => x.id === id);
  if (!d) return;
  write(read().filter((x) => x.id !== id));
  // A duplicate that isn't published yet shows the same pictures, and only this browser knows about it.
  const others = picturesHere();
  const keep = [...new Set(pictures(d.card))].filter((n) => others.has(n));
  if (d.saved?.v) forget({ ...d.saved, keep });
  if (!d.publishedId || !d.editKey) return;
  void fetch(`/api/card/${d.publishedId}`, {
    method: "DELETE", keepalive: true, headers: { "x-edit-key": d.editKey, "content-type": "application/json", ...browserHeader() }, body: JSON.stringify({ keep }),
  }).catch(() => {});
}

/** Opens a published letter here. Guests come along with their ids, so their links stay the same. */
export function importDraft(publishedId: string, editKey: string, card: Card, guests: PublicGuest[] = []) {
  const existing = read().find((d) => d.publishedId === publishedId);
  if (existing) {
    // the link in hand is the one that works: the one this device had may be from before a new one was made
    if (editKey && existing.editKey !== editKey) patchDraft(existing.id, { editKey, nextKey: undefined }, false);
    return existing.id;
  }
  const id = nanoid(10), now = Date.now();
  write([adopt({ id, card, updatedAt: now, publishedId, editKey, publishedAt: now, guests, publishedCard: fingerprint(card), publishedGuests: Object.fromEntries(guests.map((g) => [g.id, g.name.trim()])) }), ...read()]);
  return id;
}

/* ───────────── Last letter language (wizard default) ───────────── */

export function getLastLang(): Lang {
  try {
    const l = localStorage.getItem(LANG_KEY) as Lang | null;
    if (l && LANGS.includes(l)) return l;
  } catch {}
  return guessLang();
}

export function setLastLang(l: Lang) {
  try {
    localStorage.setItem(LANG_KEY, l);
  } catch {}
}
