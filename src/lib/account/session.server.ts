import "server-only";
import { randomBytes } from "node:crypto";
import { nanoid } from "nanoid";
import { provider } from "../email/provider.server";
import { same } from "../email/secret.server";
import { hasSecret, keyed, seal, unseal } from "./crypto.server";
import { db, hasDatabase, ready } from "./db.server";
import { dropCookie, getCookie, setCookie } from "./http.server";

/** Accounts exist only with a database, a secret and a way to send codes. With any missing, the app offers nothing. */
export const configured = () => hasDatabase() && hasSecret() && !!provider();
export const accountsOn = async () => configured() && ready();

/* ───────────── Who ───────────── */

/**
 * The same mailbox, the same account. Only Gmail promises that dots and +tags are one mailbox; anywhere else two
 * spellings may be two people, so they are two accounts.
 */
function identity(address: string) {
  const [user, domain] = [address.slice(0, address.lastIndexOf("@")), address.slice(address.lastIndexOf("@") + 1)];
  if (domain !== "gmail.com" && domain !== "googlemail.com") return address;
  return `${user.split("+")[0].replaceAll(".", "")}@gmail.com`;
}
const emailHash = (address: string) => keyed("email", identity(address));
export const emailOf = (account: { id: string; email: string }) => unseal(account.email, `${account.id}/email`);

/** A new account for this address. Null if it already has one. */
export async function createAccount(address: string): Promise<string | null> {
  const id = nanoid(21);
  const [row] = await (await db()).query<{ id: string }>(
    "insert into account (id, email_hash, email) values ($1, $2, $3) on conflict (email_hash) do nothing returning id",
    [id, emailHash(address), seal(address, `${id}/email`)]);
  return row?.id ?? null;
}
export async function findAccount(address: string): Promise<{ id: string; deleting: boolean } | null> {
  const [row] = await (await db()).query<{ id: string; deleting: boolean }>("select id, deleting_at is not null as deleting from account where email_hash = $1", [emailHash(address)]);
  return row ?? null;
}

/* ───────────── Sessions ─────────────
 * A random cookie; the database has only its hash. It is replaced once a day. The old one goes on working until
 * the browser shows the new one, so a lost answer signs nobody out; if it comes back after that, two places have
 * it, and the session ends for both.
 */
const DAY = 24 * 3600, IDLE_DAYS = 90, MAX_DAYS = 365;
/** Adding a passkey or deleting everything asks for a code or passkey from the last few minutes. */
export const PROVED_MINUTES = 15;

const hashOf = (token: string) => keyed("session", token);
const newToken = () => randomBytes(32).toString("base64url");

export type Session = { id: string; account: string; email: string; proved: boolean; /** Its cookie is due for a new one. */ old: boolean };

type Row = { id: string; account_id: string; hash: string; next_hash: string | null; email: string; old: boolean; proved: boolean; stale: boolean; dead: boolean; spent: boolean; pending: boolean };

export async function readSession(): Promise<Session | null> {
  const token = await getCookie("session");
  if (!token || !/^[\w-]{43}$/.test(token) || !configured()) return null;
  const { query } = await db(), h = hashOf(token);
  const [s] = await query<Row>(`
    select s.id, s.account_id, s.hash, s.next_hash, a.email,
      s.proved_at > now() - interval '${PROVED_MINUTES} minutes' as proved,
      s.rotated_at < now() - interval '1 day' as old,
      coalesce(s.next_at > now() - interval '1 minute', false) as pending,
      s.seen_at < now() - interval '1 hour' as stale,
      s.rotated_at < now() - interval '1 minute' as spent,
      (s.seen_at < now() - interval '${IDLE_DAYS} days' or s.created_at < now() - interval '${MAX_DAYS} days' or a.deleting_at is not null) as dead
    from session s join account a on a.id = s.account_id
    where s.hash = $1 or s.next_hash = $1 or s.prev_hash = $1`, [h]);
  if (!s) return null;
  if (s.dead) { await query("delete from session where id = $1", [s.id]); return null; }
  if (s.next_hash === h) {
    await query("update session set hash = next_hash, prev_hash = hash, next_hash = null, next_at = null, rotated_at = now(), seen_at = now() where id = $1 and next_hash = $2", [s.id, h]);
    s.old = false;
  } else if (s.hash !== h && s.spent) {
    // a cookie that was already replaced: somebody has a copy
    await query("delete from session where id = $1", [s.id]);
    console.error("account: a replaced session came back; ended");
    return null;
  } else if (s.stale) await query("update session set seen_at = now() where id = $1", [s.id]);
  return { id: s.id, account: s.account_id, email: emailOf({ id: s.account_id, email: s.email }), proved: s.proved, old: s.old && !s.pending && s.hash === h };
}

/** Signs this browser in, always with a new cookie. Whatever it had before ends. */
export async function openSession(account: string) {
  const before = await getCookie("session"), token = newToken();
  const d = await db();
  await d.tx(async (q) => {
    if (before) { const h = hashOf(before); await q("delete from session where hash = $1 or next_hash = $1 or prev_hash = $1", [h]); }
    await q("insert into session (id, account_id, hash) values ($1, $2, $3)", [nanoid(), account, hashOf(token)]);
  });
  await setCookie("session", token, IDLE_DAYS * DAY);
  const [a] = await d.query<{ email: string }>("select email from account where id = $1", [account]);
  if (a) await setCookie("known", knownMac(emailOf({ id: account, email: a.email })), MAX_DAYS * DAY);
}

/**
 * This address already got in from this browser. It opens nothing; it only gives this browser its own allowance of
 * codes, so a stranger asking for many doesn't leave out whose address it is. It stays after signing out.
 */
const knownMac = (address: string) => keyed("known", identity(address));
export const knows = async (address: string) => same((await getCookie("known")) ?? "", knownMac(address));

/** Gives the browser its next cookie. Only one of several requests at once does it. */
export async function rotate(s: Session) {
  const token = newToken();
  const [won] = await (await db()).query(
    "update session set next_hash = $2, next_at = now() where id = $1 and (next_at is null or next_at < now() - interval '1 minute') returning id", [s.id, hashOf(token)]);
  if (won) await setCookie("session", token, IDLE_DAYS * DAY);
}

export async function closeSession(s: Session | null, everywhere: boolean) {
  if (s) await (await db()).query(everywhere ? "delete from session where account_id = $1" : "delete from session where id = $1", [everywhere ? s.account : s.id]);
  await dropCookie("session");
}

/* ───────────── "I just confirmed this address, to send" ─────────────
 * The pass to send emails lives where scripts can read it and lasts 90 days, so it never opens an account. What
 * allows saving without a second code is this cookie: set when the code was right, for half an hour, and good
 * only to create an account for that address. If it already has one, it takes a code of its own.
 */
const MAIL_MINUTES = 30;
const mailMac = (address: string, until: string) => keyed("just-confirmed", `${until}:${address}`);

export async function noteConfirmed(address: string) {
  if (!configured()) return;
  const until = String(Date.now() + MAIL_MINUTES * 60_000);
  await setCookie("mail", `${until}.${mailMac(address, until)}`, MAIL_MINUTES * 60);
}
export async function justConfirmed(address: string): Promise<boolean> {
  const m = /^(\d{13})\.([\w-]{43})$/.exec((await getCookie("mail")) ?? "");
  return !!m && Number(m[1]) > Date.now() && same(m[2], mailMac(address, m[1]));
}
