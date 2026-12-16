import "server-only";
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type AuthenticatorTransport, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { randomBytes } from "node:crypto";
import { SITE_URL } from "../site";
import { keyed } from "./crypto.server";
import { db } from "./db.server";
import { complain, dropCookie, getCookie, setCookie } from "./http.server";

/**
 * Passkeys: signing in with the phone's or computer's own lock. The device says who it is, so nobody types an
 * address and nothing tells whether one has an account.
 */
const MAX = 10, MINUTES = 5;

/** Where this is running. In production only the real address counts, whatever the request says. */
function site(req: Request) {
  if (process.env.VERCEL_ENV === "production") return new URL(SITE_URL);
  return new URL(req.headers.get("origin") ?? SITE_URL); // already checked to be this same host
}

async function ask(value: string, account: string | null) {
  const token = randomBytes(32).toString("base64url");
  await (await db()).query(`insert into challenge (hash, value, account_id, expires_at) values ($1, $2, $3, now() + interval '${MINUTES} minutes')`, [keyed("ask", token), value, account]);
  await setCookie("ask", token, MINUTES * 60);
}
/** What this browser was asked to sign. Works once, and only for what it was asked. */
async function asked(account: string | null): Promise<string | null> {
  const token = await getCookie("ask");
  if (!token) return null;
  await dropCookie("ask");
  const [row] = await (await db()).query<{ value: string; account_id: string | null; ok: boolean }>("delete from challenge where hash = $1 returning value, account_id, expires_at > now() as ok", [keyed("ask", token)]);
  return row?.ok && row.account_id === account ? row.value : null;
}

export async function listPasskeys(account: string) {
  return (await (await db()).query<{ id: string; at: Date }>("select id, created_at as at from passkey where account_id = $1 order by created_at", [account])).map((p) => ({ id: p.id, at: new Date(p.at).getTime() }));
}
export const removePasskey = async (account: string, id: string) => void (await (await db()).query("delete from passkey where account_id = $1 and id = $2", [account, id]));

export async function addOptions(req: Request, account: string, email: string) {
  const have = await (await db()).query<{ id: string; transports: AuthenticatorTransport[] }>("select id, transports from passkey where account_id = $1", [account]);
  if (have.length >= MAX) return null;
  const options = await generateRegistrationOptions({
    rpName: "Magic Envelope", rpID: site(req).hostname, userName: email, userID: new Uint8Array(Buffer.from(account)), attestationType: "none",
    excludeCredentials: have, authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await ask(options.challenge, account);
  return options;
}
export async function add(req: Request, account: string, response: RegistrationResponseJSON): Promise<boolean> {
  const challenge = await asked(account), here = site(req);
  if (!challenge) return false;
  const r = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: here.origin, expectedRPID: here.hostname, requireUserVerification: true }).catch((e) => { complain("passkey", e); return null; });
  if (!r?.verified) return false;
  const c = r.registrationInfo.credential;
  const [row] = await (await db()).query("insert into passkey (id, account_id, public_key, counter, transports) values ($1, $2, $3, $4, $5) on conflict (id) do nothing returning id",
    [c.id, account, Buffer.from(c.publicKey).toString("base64"), c.counter, c.transports ?? []]);
  return !!row;
}

export async function openOptions(req: Request) {
  const options = await generateAuthenticationOptions({ rpID: site(req).hostname, userVerification: "required" });
  await ask(options.challenge, null);
  return options;
}
/** The account a passkey opens, or null. */
export async function openWith(req: Request, response: AuthenticationResponseJSON): Promise<string | null> {
  const challenge = await asked(null), here = site(req);
  if (!challenge || typeof response?.id !== "string") return null;
  const { query } = await db();
  const [p] = await query<{ id: string; account_id: string; public_key: string; counter: string; transports: AuthenticatorTransport[] }>(
    "select p.* from passkey p join account a on a.id = p.account_id where p.id = $1 and a.deleting_at is null", [response.id]);
  if (!p) return null;
  const r = await verifyAuthenticationResponse({
    response, expectedChallenge: challenge, expectedOrigin: here.origin, expectedRPID: here.hostname, requireUserVerification: true,
    credential: { id: p.id, publicKey: new Uint8Array(Buffer.from(p.public_key, "base64")), counter: Number(p.counter), transports: p.transports },
  }).catch((e) => { complain("passkey", e); return null; });
  if (!r?.verified) return null;
  await query("update passkey set counter = $2 where id = $1", [p.id, r.authenticationInfo.newCounter]);
  return p.account_id;
}
