import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { mailbox } from "./safe";

/**
 * Addresses are never written down here, only their keyed hash: enough to recognise one when it comes back,
 * useless without the key. Changing EMAIL_SECRET forgets every opt-out, so it must never change.
 */
export function keyed(what: string, value: string) {
  const secret = process.env.EMAIL_SECRET || "local development only";
  return createHmac("sha256", secret).update(`${what}:${value}`).digest("base64url");
}

/**
 * A connection, only to tell one from another within `what`: a short keyed mark, never the address. Null without the
 * key, because then the mark could be worked back to it.
 */
export const connectionMark = (what: string, connection: string) =>
  process.env.VERCEL && !process.env.EMAIL_SECRET ? null : keyed(`connection:${what}`, connection).slice(0, 12);

/** Who a mailbox is, however the address is written. */
export const personOf = (address: string) => keyed("person", mailbox(address));

export function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The pass inside a "don't email me again" link: it names a mailbox without saying which. */
export const stopToken = (person: string) => `${person}.${keyed("stop", person).slice(0, 22)}`;
export function personOfToken(token: string | null | undefined): string | null {
  const m = /^([\w-]{43})\.([\w-]{22})$/.exec(token ?? "");
  return m && same(m[2], keyed("stop", m[1]).slice(0, 22)) ? m[1] : null;
}
