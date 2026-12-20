/**
 * Your people: everyone you have invited, across all your letters, to pick again with a tap. One list per
 * device, and per account when signed in. Two devices put theirs together person by person: the newer change to
 * someone wins, and someone removed stays removed unless they are changed again afterwards.
 */
import { z } from "zod";
import { canonical, hash } from "./changes";
import { mergePeople } from "./guests";
import type { Guest } from "./model";

export const PEOPLE_MAX = 2000;
const GONE_MAX = 2000;
const pid = z.string().regex(/^[\w-]{4,16}$/);
const at = z.number().finite();

export const Person = z.object({
  id: pid, name: z.string().max(80), phone: z.string().max(40).optional(), email: z.string().max(120).optional(),
  /** When it was last changed, to tell which of two devices changed it last. */
  at,
});
export type Person = z.infer<typeof Person>;
export const BookData = z.object({ people: z.array(Person).max(PEOPLE_MAX), gone: z.record(pid, at).default({}) });
export type BookData = z.infer<typeof BookData>;

export const EMPTY_BOOK: BookData = { people: [], gone: {} };
export const bookDigest = (b: BookData) => hash(canonical(b));

const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();
/** Alphabetical, the way people look for a name. */
export const byName = (a: Person, b: Person) => fold(a.name || a.phone || a.email || "").localeCompare(fold(b.name || b.phone || b.email || ""), undefined, { numeric: true });

/** Who matches what is being typed: by name, any part of it, or by phone or email. */
export function search(people: Person[], q: string): Person[] {
  const f = fold(q), digits = q.replace(/\D/g, "");
  if (!f) return people;
  return people.filter((p) => {
    const name = fold(p.name);
    return name.startsWith(f) || name.split(" ").some((w) => w.startsWith(f)) || (f.length > 2 && name.includes(f))
      || (!!p.email && fold(p.email).includes(f)) || (digits.length > 3 && !!p.phone && p.phone.replace(/\D/g, "").includes(digits));
  });
}

/** Two devices' lists, as one. Nothing either of them knows about is lost, and nobody shows twice. */
export function mergeBooks(a: BookData, b: BookData, now = Date.now()): BookData {
  const gone: Record<string, number> = { ...a.gone };
  for (const [id, t] of Object.entries(b.gone)) gone[id] = Math.max(gone[id] ?? 0, t);
  const byId = new Map<string, Person>();
  for (const p of [...a.people, ...b.people]) {
    const x = byId.get(p.id);
    if (!x || p.at > x.at) byId.set(p.id, p);
  }
  const alive = [...byId.values()].filter((p) => !(gone[p.id] >= p.at));
  return twinsOut({ people: alive, gone }, now);
}

/** The same person written on two devices before they met: one stays, with all there is of them. */
function twinsOut(b: BookData, now: number): BookData {
  const sorted = [...b.people].sort((x, y) => x.id.localeCompare(y.id));
  const { guests } = mergePeople([], sorted as Guest[], PEOPLE_MAX);
  const kept = new Set(guests.map((g) => g.id));
  const gone = { ...b.gone };
  for (const p of sorted) if (!kept.has(p.id)) gone[p.id] = now;
  const at = new Map(sorted.map((p) => [p.id, p.at]));
  const people = guests.map((g) => {
    const before = sorted.find((p) => p.id === g.id)!;
    const same = before.name === g.name && before.phone === g.phone && before.email === g.email;
    return { ...g, at: same ? at.get(g.id)! : now } as Person;
  });
  // the oldest removals are forgotten first: by then every device has seen them
  const old = Object.entries(gone).sort((x, y) => y[1] - x[1]).slice(0, GONE_MAX);
  return { people, gone: Object.fromEntries(old) };
}

/**
 * People from a letter go into the list: someone new is added, someone already there gets what was missing (a
 * phone typed later). `was`: how this guest was before an edit, so the person is changed rather than added again.
 */
export function learn(book: BookData, guests: Pick<Guest, "name" | "phone" | "email">[], newId: () => string, now = Date.now(), was?: Pick<Guest, "name" | "phone" | "email">): BookData {
  const real = guests.filter((g) => g.name.trim() || g.phone?.trim() || g.email?.trim());
  if (!real.length) return book;
  let people = book.people;
  if (was && real.length === 1) {
    const same = (p: Person) => fold(p.name) === fold(was.name) && (p.phone ?? "") === (was.phone ?? "") && (p.email ?? "") === (was.email ?? "");
    const i = people.findIndex(same);
    if (i >= 0) {
      const g = real[0], p = people[i];
      if (p.name === g.name.trim() && p.phone === (g.phone || undefined) && p.email === (g.email || undefined)) return book;
      people = people.with(i, { ...p, name: g.name.trim(), phone: g.phone?.trim() || undefined, email: g.email?.trim() || undefined, at: now });
      return { ...book, people };
    }
  }
  const more = real.map((g) => ({ id: newId(), name: g.name.trim(), phone: g.phone?.trim() || undefined, email: g.email?.trim() || undefined }));
  const r = mergePeople(people as Guest[], more, PEOPLE_MAX);
  const before = new Map(people.map((p) => [p.id, p]));
  const next = r.guests.map((g) => {
    const p = before.get(g.id);
    if (!p) return { ...g, at: now } as Person;
    return p.name === g.name && p.phone === g.phone && p.email === g.email ? p : ({ ...p, ...g, at: now } as Person);
  });
  return next.every((p, i) => p === people[i]) && next.length === people.length ? book : { ...book, people: next };
}

/** A guest for a letter, from someone on the list. A new id: each letter has its own links. */
export const asGuest = (p: Person, id: string): Guest => ({ id, name: p.name, ...(p.phone ? { phone: p.phone } : {}), ...(p.email ? { email: p.email } : {}) });

const digitsOf = (s = "") => s.replace(/\D/g, "");
/**
 * Who of your people is already on a letter: the same contact, or the same name where one of them has no contact.
 * Built once per list of guests, so asking it for hundreds of people stays quick.
 */
export function letterIndex(guests: Pick<Guest, "name" | "phone" | "email">[]): (p: Person) => boolean {
  const phones = new Set<string>(), emails = new Set<string>(), bare = new Set<string>(), names = new Set<string>();
  for (const g of guests) {
    const d = digitsOf(g.phone), e = fold(g.email ?? ""), n = fold(g.name);
    if (d) phones.add(d);
    if (e) emails.add(e);
    if (n) (d || e ? names : bare).add(n);
  }
  return (p) => {
    const d = digitsOf(p.phone), e = fold(p.email ?? ""), n = fold(p.name);
    if ((d && phones.has(d)) || (e && emails.has(e))) return true;
    return !!n && (bare.has(n) || (!d && !e && names.has(n)));
  };
}

/** Who to offer first: the people on most of your letters, then the newest. */
export function ranked(people: Person[], letters: Pick<Guest, "name" | "phone" | "email">[][]): Person[] {
  const on = letters.map(letterIndex);
  const uses = new Map(people.map((p) => [p.id, on.reduce((n, has) => n + (has(p) ? 1 : 0), 0)]));
  return [...people].sort((a, b) => uses.get(b.id)! - uses.get(a.id)! || b.at - a.at);
}
