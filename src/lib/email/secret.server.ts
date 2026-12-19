import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { connectionOf, networkOf } from "../ratelimit.server";
import { read, update } from "../records.server";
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
 * A connection, only to tell one from another within `what`: a short keyed mark, never the address. The limits that
 * use it can't depend on a setting somebody forgot, so without EMAIL_SECRET the key is a random one in the store.
 * It's second best: whoever could read the whole store could work a mark back to an address.
 */
export async function connectionMark(what: string, connection: string): Promise<string> {
  const said = `connection:${what}:${connection}`;
  if (process.env.EMAIL_SECRET || !process.env.VERCEL) return keyed(`connection:${what}`, connection).slice(0, 12);
  spare ??= storedKey().catch((e) => { spare = undefined; throw e; });
  return createHmac("sha256", await spare).update(said).digest("base64url").slice(0, 12);
}
/** The marks of whoever asks: their connection and, in IPv6, the network around it. In IPv4 both are the same address. */
export type Marks = { from: string; net?: string };
export async function marksOf(what: string, req: Request): Promise<Marks> {
  const from = connectionOf(req), net = networkOf(req);
  return { from: await connectionMark(what, from), net: net === from ? undefined : await connectionMark(what, net) };
}
let spare: Promise<string> | undefined;
const SPARE = "secret/marks.json";
async function storedKey(): Promise<string> {
  console.error("EMAIL_SECRET is missing: set it, whether or not emails are used");
  await update<{ key: string }>(SPARE, (now) => (now ? null : { key: randomBytes(32).toString("base64url") }));
  return (await read<{ key: string }>(SPARE))!.key;
}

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
