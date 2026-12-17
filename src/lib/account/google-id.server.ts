import "server-only";
import { createHash, createPublicKey, verify, type JsonWebKey } from "node:crypto";
import { SITE_URL } from "../site";
import { same } from "../email/secret.server";

/**
 * What we say to Google and how we check what it answers: OpenID Connect, code flow with PKCE, on the server. Who
 * gets into which account is decided in ./google.server.ts.
 *
 * The addresses and the issuer are written here, as Google publishes them in its discovery document, so nothing that
 * arrives can change them. GOOGLE_TEST_URL points to an imitation on this computer, for tests; never on Vercel.
 */
const ISSUER = "https://accounts.google.com";
function urls() {
  const test = process.env.VERCEL ? undefined : process.env.GOOGLE_TEST_URL;
  if (test && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(test)) return { ask: `${test}/auth`, token: `${test}/token`, keys: `${test}/certs` };
  return { ask: `${ISSUER}/o/oauth2/v2/auth`, token: "https://oauth2.googleapis.com/token", keys: "https://www.googleapis.com/oauth2/v3/certs" };
}
const id = () => process.env.GOOGLE_CLIENT_ID?.trim() ?? "", secret = () => process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
export const hasGoogle = () => !!id() && !!secret();

/** Where Google sends people back. Always this one, whatever the request says: it is the one written in Google's console. */
export const returnAddress = () => `${new URL(SITE_URL).origin}/api/account/google/back`;

/** Where to go to choose a Google account. `choose`: make them pick one, also if there is only one. */
export function askUrl(o: { state: string; nonce: string; verifier: string; lang: string; choose: boolean }) {
  const u = new URL(urls().ask);
  u.search = new URLSearchParams({
    client_id: id(), redirect_uri: returnAddress(), response_type: "code", scope: "openid email", state: o.state, nonce: o.nonce,
    code_challenge: createHash("sha256").update(o.verifier).digest("base64url"), code_challenge_method: "S256", hl: o.lang, ...(o.choose ? { prompt: "select_account" } : {}),
  }).toString();
  return u.toString();
}
/** Newer answers say who they come from. If this one does, it has to be Google. */
export const fromGoogle = (iss: string | null) => iss === null || iss === ISSUER;

/** Who Google says it is. `sure`: Google runs that mailbox, or its organization's, so it knows whose it is today. */
export type Person = { sub: string; email: string; sure: boolean };

/** The code, for who they are. Nothing Google gives us is kept: the token is read here and forgotten. */
export async function personFrom(code: string, verifier: string, nonce: string): Promise<Person | null> {
  const r = await fetch(urls().token, {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({ grant_type: "authorization_code", code, code_verifier: verifier, client_id: id(), client_secret: secret(), redirect_uri: returnAddress() }),
  });
  const body = (await r.json().catch(() => null)) as { id_token?: unknown; error?: unknown } | null;
  if (!r.ok || typeof body?.id_token !== "string") {
    // the name of the error only: "invalid_client" means the settings are wrong, and that has to be seen
    console.error("account: google said no:", r.status, typeof body?.error === "string" ? body.error.slice(0, 40).replace(/[^\w-]/g, "") : "");
    return null;
  }
  return readToken(body.id_token, nonce);
}

type Claims = { iss?: unknown; aud?: unknown; azp?: unknown; exp?: unknown; iat?: unknown; nonce?: unknown; sub?: unknown; email?: unknown; email_verified?: unknown; hd?: unknown };
const part = (s: string) => { try { const v: unknown = JSON.parse(Buffer.from(s, "base64url").toString("utf8")); return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null; } catch { return null; } };
const SKEW = 60; // seconds our clock and Google's may differ

/** Reads Google's signed answer, or null if anything about it isn't right. */
export async function readToken(token: string, nonce: string): Promise<Person | null> {
  const no = (why: string) => { console.error("account: google token refused:", why); return null; };
  const bits = token.length < 10_000 ? token.split(".") : [];
  if (bits.length !== 3) return no("shape");
  const head = part(bits[0]), c = part(bits[1]) as Claims | null;
  // only the way Google signs: never "none", nor one where our own secret or a public key would do
  if (!head || !c || head.alg !== "RS256" || typeof head.kid !== "string" || head.crit !== undefined) return no("header");
  const key = await keyNamed(head.kid);
  if (!key || !verify("RSA-SHA256", Buffer.from(`${bits[0]}.${bits[1]}`), key, Buffer.from(bits[2], "base64url"))) return no("signature");

  const now = Date.now() / 1000;
  if (c.iss !== ISSUER && c.iss !== "accounts.google.com") return no("issuer");
  if (c.aud !== id() || (c.azp !== undefined && c.azp !== id())) return no("audience");
  if (typeof c.exp !== "number" || c.exp <= now - SKEW || typeof c.iat !== "number" || c.iat > now + SKEW) return no("time");
  if (typeof c.nonce !== "string" || !same(c.nonce, nonce)) return no("nonce");
  if (typeof c.sub !== "string" || !/^[\x21-\x7e]{1,255}$/.test(c.sub)) return no("subject");
  if (typeof c.email !== "string" || (c.email_verified !== true && c.email_verified !== "true")) return no("email not verified");
  const email = c.email.toLowerCase(), domain = email.slice(email.lastIndexOf("@") + 1);
  return { sub: c.sub, email, sure: domain === "gmail.com" || domain === "googlemail.com" || (typeof c.hd === "string" && c.hd.toLowerCase() === domain) };
}

/* ───────────── Google's public keys ───────────── */

let keys = new Map<string, JsonWebKey>(), until = 0, askedAt = 0;
/** They change every few weeks. Kept as long as Google says; a name we don't know makes us look again, at most once a minute. */
async function keyNamed(kid: string) {
  if (Date.now() > until || (!keys.has(kid) && Date.now() - askedAt > 60_000)) {
    askedAt = Date.now();
    const r = await fetch(urls().keys, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const list = r.ok ? ((await r.json()) as { keys?: (JsonWebKey & { kid?: string; use?: string })[] }).keys : null;
    if (!Array.isArray(list)) throw new Error("google keys");
    keys = new Map(list.flatMap((k) => (k.kid && k.kty === "RSA" && (k.use ?? "sig") === "sig" ? [[k.kid, k] as const] : [])));
    until = Date.now() + Math.min(24 * 3600, Math.max(60, Number(/max-age=(\d+)/.exec(r.headers.get("cache-control") ?? "")?.[1]) || 300)) * 1000;
  }
  const jwk = keys.get(kid);
  return jwk ? createPublicKey({ key: jwk, format: "jwk" }) : null;
}
/** For tests. */
export const forgetKeys = () => { keys = new Map(); until = askedAt = 0; };
