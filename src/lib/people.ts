"use client";

import { nanoid } from "nanoid";
import { useSyncExternalStore } from "react";
import { allDrafts } from "./drafts";
import type { Guest } from "./model";
import { BookData, bookDigest, byName, EMPTY_BOOK, learn, type Person } from "./people-book";

/**
 * Your people, on this device (lib/people-book.ts). The first time, it starts with everyone on the letters already
 * here. With an account, lib/account/sync.ts keeps it the same as the account's.
 */
const KEY = "me:people";
/** The account it was last the same as: whose, its version there and what it was like then. */
export type BookSaved = { as: string; v: number; digest: string };
type Stored = BookData & { saved?: BookSaved };

const listeners = new Set<() => void>();
let cache: Stored | null = null;

function seed(): Stored {
  const drafts = [...allDrafts()].sort((a, b) => a.updatedAt - b.updatedAt);
  let book: BookData = EMPTY_BOOK;
  for (const d of drafts) book = learn(book, d.guests ?? [], () => nanoid(8), d.updatedAt);
  return book;
}

function read(): Stored {
  if (cache) return cache;
  let raw: unknown = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch {}
  if (raw === null) {
    cache = seed();
    if (cache.people.length) keep(cache);
    return cache;
  }
  const r = BookData.safeParse(raw);
  const saved = (raw as { saved?: BookSaved })?.saved;
  cache = r.success ? { ...r.data, ...(saved ? { saved } : {}) } : { ...EMPTY_BOOK };
  return cache;
}

function keep(next: Stored) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* full or private: this page still has it */ }
}

function write(next: Stored) {
  cache = next;
  keep(next);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const other = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  addEventListener("storage", other);
  return () => { listeners.delete(l); removeEventListener("storage", other); };
}

export const getBook = (): Stored => read();
export const onBook = subscribe;
/** For sync: replaces the whole list, and where it stands with the account. */
export const putBook = (change: (now: Stored) => Stored) => write(change(read()));

const EMPTY: Stored = { ...EMPTY_BOOK };
const SERVER = () => EMPTY;
/** Everyone, alphabetically. */
export function usePeople(): Person[] {
  const b = useSyncExternalStore(subscribe, read, SERVER);
  return sorted(b);
}
const sortedOf = new WeakMap<Stored, Person[]>();
const sorted = (b: Stored) => { let s = sortedOf.get(b); if (!s) sortedOf.set(b, (s = [...b.people].sort(byName))); return s; };

/** Guests added to a letter, or one changed there, go on the list too. */
export const remember = (guests: Pick<Guest, "name" | "phone" | "email">[], was?: Pick<Guest, "name" | "phone" | "email">) => {
  const now = read(), next = learn(now, guests, () => nanoid(8), Date.now(), was);
  if (next !== now) write({ ...now, ...next });
};

/** Adds people to the list, nobody twice. Says who is new, and how many were already there. */
export function addPeople(more: Pick<Guest, "name" | "phone" | "email">[]): { added: string[]; merged: number } {
  const was = new Set(read().people.map((p) => p.id));
  remember(more);
  const added = read().people.filter((p) => !was.has(p.id)).map((p) => p.id);
  return { added, merged: Math.max(0, more.length - added.length) };
}

export function editPerson(p: Person) {
  const now = read();
  write({ ...now, people: now.people.map((x) => (x.id === p.id ? { ...p, at: Date.now() } : x)) });
}

/** Off the list. It returns them, to put them back. Letters keep their guests. */
export function removePerson(id: string): Person | undefined {
  const now = read(), p = now.people.find((x) => x.id === id);
  if (!p) return;
  write({ ...now, people: now.people.filter((x) => x.id !== id), gone: { ...now.gone, [id]: Date.now() } });
  return p;
}
export function restorePerson(p: Person) {
  const now = read(), gone = { ...now.gone };
  delete gone[p.id];
  write({ ...now, people: [...now.people.filter((x) => x.id !== p.id), { ...p, at: Date.now() }], gone });
}

/** Has it changed since it was last the same as the account's? */
export const bookDirty = (tag: string) => { const b = read(); return b.saved?.as !== tag || b.saved.digest !== bookDigest({ people: b.people, gone: b.gone }); };
/** Off this device, with the account's letters. */
export const clearBook = (tag: string) => { if (read().saved?.as === tag) write({ ...EMPTY_BOOK }); };
