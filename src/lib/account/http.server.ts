import "server-only";
import { cookies } from "next/headers";
import { SITE_URL } from "../site";

/**
 * Cookies of accounts. No script can read them and no other site can send them. On https their name starts with
 * __Host-, so not even a subdomain can plant one. Safari doesn't take Secure cookies on http://localhost.
 */
const secure = !!process.env.VERCEL || SITE_URL.startsWith("https:");
const name = (what: string) => `${secure ? "__Host-" : ""}me-${what}`;
type Which = "session" | "mail" | "ask";

export const getCookie = async (what: Which) => (await cookies()).get(name(what))?.value;
export const setCookie = async (what: Which, value: string, seconds: number) =>
  (await cookies()).set(name(what), value, { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: seconds });
export const dropCookie = (what: Which) => setCookie(what, "", 0);

/**
 * The request comes from a page of ours. Anything that changes something with a session asks for it, besides the
 * cookie being SameSite=Strict. Browsers always send Origin on these requests; no Origin, no access.
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const site = req.headers.get("sec-fetch-site");
  if (!origin || !host || !URL.canParse(origin) || (site && site !== "same-origin")) return false;
  return new URL(origin).host === host;
}

/** Errors by name only: the database's own messages can quote what was being saved. */
export const complain = (where: string, e: unknown) =>
  console.error(`account: ${where}:`, (e as { code?: string })?.code ?? (e as Error)?.name ?? "error");
