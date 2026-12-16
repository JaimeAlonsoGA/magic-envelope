/**
 * Do guests see what the host sees? Publishing keeps a fingerprint of what went out; comparing it with the
 * draft answers exactly (undoing an edit counts as "no changes"), where a timestamp could only guess.
 */
import { rsvpContact } from "./blocks";
import type { Block, Card, Draft, Guest } from "./model";

/** Same content, same string: keys sorted, unset values dropped. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join()}]`;
  if (v && typeof v === "object")
    return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${canonical(x)}`).join()}}`;
  return JSON.stringify(v) ?? "";
}

/** cyrb53: small, fast, and plenty to tell two versions of one letter apart. */
export function hash(s: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** With a contact, an RSVP shows either way: turning `collect` on changes nothing a guest can see. */
const visible = (b: Block) => (b.type === "rsvp" && rsvpContact(b) ? { ...b, collect: true } : b);

export const fingerprint = (card: Card) => hash(canonical({ ...card, blocks: card.blocks.map(visible) }));

type Names = Record<string, string>;
/** Guests with a link of their own: anyone with a name or a contact, and whoever already had one. */
export const linked = (guests: Guest[] | undefined, published: Names = {}) =>
  (guests ?? []).filter((g) => g.name.trim() || g.phone?.trim() || g.email?.trim() || g.id in published);
export const namesOf = (guests: Guest[] | undefined, published?: Names): Names => Object.fromEntries(linked(guests, published).map((g) => [g.id, g.name.trim()]));

/**
 * `behind`: guests who open their link see an older version. `unsynced`: the link isn't ready for what's
 * on screen (never published, behind, or a new guest whose own link doesn't know their name yet).
 */
export function changes(d: Draft): { behind: boolean; unsynced: boolean } {
  if (!d.publishedId) return { behind: false, unsynced: true };
  if (!d.publishedCard) { // published before fingerprints were kept
    const behind = d.updatedAt > (d.publishedAt ?? 0);
    return { behind, unsynced: behind };
  }
  const then = d.publishedGuests ?? {}, now = namesOf(d.guests, then);
  const behind = fingerprint(d.card) !== d.publishedCard || Object.entries(then).some(([id, name]) => now[id] !== name);
  return { behind, unsynced: behind || Object.keys(now).some((id) => !(id in then)) };
}
