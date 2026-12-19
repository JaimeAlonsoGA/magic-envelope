import "server-only";
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

/**
 * What accounts and replies keep secret, all from ACCOUNT_SECRET. Changing it loses every saved list, account and reply,
 * so it never changes.
 */
const secret = () => process.env.ACCOUNT_SECRET || ((process.env.DATABASE_URL === "local" || process.env.NODE_ENV === "development") && !process.env.VERCEL ? "local development only, never in production" : "");
export const hasSecret = () => secret().length >= 32;

const keys = new Map<string, Buffer>();
function key(what: string) {
  const id = `${what}\n${secret()}`;
  let k = keys.get(id);
  if (!k) keys.set(id, (k = Buffer.from(hkdfSync("sha256", secret(), "magic-envelope", what, 32))));
  return k;
}

export const keyed = (what: string, value: string) => createHmac("sha256", key(`hash:${what}`)).update(value).digest("base64url");

/** Encrypted for one place: `where` has to be the same to open it, so a row can't be moved to another account. */
export function seal(text: string, where: string): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key("data"), iv);
  c.setAAD(Buffer.from(where));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `1.${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64")}`;
}
export function unseal(sealed: string, where: string): string {
  if (!sealed.startsWith("1.")) throw new Error("unknown seal");
  const all = Buffer.from(sealed.slice(2), "base64");
  const d = createDecipheriv("aes-256-gcm", key("data"), all.subarray(0, 12), { authTagLength: 16 });
  d.setAAD(Buffer.from(where));
  d.setAuthTag(all.subarray(12, 28));
  return Buffer.concat([d.update(all.subarray(28)), d.final()]).toString("utf8");
}
