/**
 * Two devices, one letter. What only one of them changed is taken from that one. Guests are put together one by
 * one. If both changed the invitation itself, the one that was saved first stays, with its link, and the other
 * is kept whole as a copy: nothing anybody wrote is thrown away, and nobody's words are mixed with another's.
 */
import { nanoid } from "nanoid";
import { canonical, hash } from "../changes";
import type { Base, Draft, Guest } from "../model";
import type { Content } from "./letters";

const of = (v: unknown) => hash(canonical(v));

/** What of a draft is saved. Its key, what is being done on this device and where it is saved stay here. */
export function contentOf(d: Draft): Content {
  const { card, updatedAt, publishedAt, publishedCard, rsvpNew, copy, guests, sent, how, reminded, mail, publishedGuests, publishedId } = d;
  const c = { card, updatedAt, publishedAt, publishedCard, rsvpNew, copy, guests, sent, how, reminded, mail, publishedGuests, publishedId };
  return Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) as Content;
}
export const digest = (c: Content) => of({ ...c, updatedAt: undefined });
const people = (c: Pick<Content, "guests">) => Object.fromEntries((c.guests ?? []).map((g) => [g.id, of(g)]));
export const baseOf = (c: Content): Base => ({ card: of(c.card), guests: people(c) });
/** The host wrote something since then (a mark of "sent" isn't writing). */
export const wrote = (c: Content, base: Base | null) => !base || of(c.card) !== base.card || of(people(c)) !== of(base.guests);

export type Merged = { letter: Content; /** What this device had that can't share the letter. `link`: it has a link of its own. */ copy?: { link: boolean } };

export function merge(base: Base | null, mine: Content, theirs: Content): Merged {
  if (mine.publishedId && theirs.publishedId && mine.publishedId !== theirs.publishedId) return { letter: theirs, copy: { link: true } };
  const m = of(mine.card), t = of(theirs.card);
  const both = m !== t && m !== base?.card && t !== base?.card;
  const { guests, moved } = mergeGuests(base?.guests ?? null, mine.guests ?? [], theirs.guests ?? []);
  const last = (mine.publishedAt ?? 0) > (theirs.publishedAt ?? 0) ? mine : theirs;
  const at = <T,>(rec: Record<string, T> | undefined) => (rec ? Object.fromEntries(Object.entries(rec).map(([k, v]) => [moved[k] ?? k, v])) : {});
  const sent = latest(at(mine.sent), theirs.sent, (x) => x), mail = latest(at(mine.mail), theirs.mail, (x) => x.at);
  const how = { ...theirs.how };
  for (const [k, v] of Object.entries(at(mine.how))) if (!how[k] || (at(mine.sent)[k] ?? 0) > (theirs.sent?.[k] ?? 0)) how[k] = v;
  const letter: Content = {
    ...theirs,
    card: t !== m && t === base?.card ? mine.card : theirs.card,
    updatedAt: Math.max(mine.updatedAt, theirs.updatedAt),
    publishedId: theirs.publishedId ?? mine.publishedId,
    publishedAt: last.publishedAt, publishedCard: last.publishedCard, publishedGuests: last.publishedGuests, rsvpNew: last.rsvpNew,
    guests: guests.length || mine.guests || theirs.guests ? guests : undefined,
    sent, mail, how, reminded: latest(at(mine.reminded), theirs.reminded, (x) => x),
  };
  const clean = Object.fromEntries(Object.entries(letter).filter(([, v]) => v !== undefined && !(v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length))) as Content;
  return { letter: clean, ...(both ? { copy: { link: false } } : {}) };
}

function latest<T>(a: Record<string, T>, b: Record<string, T> = {}, when: (x: T) => number) {
  const out = { ...b };
  for (const [k, v] of Object.entries(a)) if (!(k in out) || when(v) > when(out[k])) out[k] = v;
  return out;
}

/** `moved`: my guests that had to take a new id, because the other device gave theirs to somebody else. */
function mergeGuests(base: Record<string, string> | null, mine: Guest[], theirs: Guest[]): { guests: Guest[]; moved: Record<string, string> } {
  const my = new Map(mine.map((g) => [g.id, g])), their = new Map(theirs.map((g) => [g.id, g]));
  const same = (g: Guest) => base?.[g.id] === of(g);
  const guests: Guest[] = [], moved: Record<string, string> = {};
  for (const t of theirs) {
    const m = my.get(t.id);
    if (!m) { if (!(base && same(t))) guests.push(t); continue; } // removed here, and they didn't touch it: it goes
    if (of(m) === of(t) || same(m)) { guests.push(t); continue; }
    if (same(t)) { guests.push(m); continue; }
    const one = fit(m, t);
    if (one) { guests.push(one); continue; }
    moved[m.id] = nanoid(6);
    guests.push(t, { ...m, id: moved[m.id] });
  }
  for (const m of mine) if (!their.has(m.id) && !(base && same(m))) guests.push(m);
  return { guests, moved };
}

/** The same person with a piece from each side, if no piece contradicts another. */
function fit(a: Guest, b: Guest): Guest | null {
  const out = { ...b };
  for (const k of ["name", "phone", "email"] as const) {
    const x = a[k]?.trim(), y = b[k]?.trim();
    if (x && y && x !== y) return null;
    if (x && !y) out[k] = a[k]!;
  }
  return out;
}
