import "server-only";
import { limited } from "../ratelimit.server";
import { complain, sameOrigin } from "./http.server";
import { accountsOn, readSession, type Session } from "./session.server";

const HEADERS = { "cache-control": "no-store" };
export const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });
export const fail = (error: string, status: number) => answer({ error }, status);
export const done = () => new Response(null, { status: 204, headers: HEADERS });

const HOUR = 3600_000;
type Ctx = { params: Promise<Record<string, string>> };
type Handler<S> = (req: Request, session: S, params: Record<string, string>) => Promise<Response>;

/**
 * Every account route goes through here: accounts are on, the request comes from one of our pages, not too many of
 * them, and nothing about what failed leaves except that it did. `max`: requests an hour from one connection.
 */
function guarded(name: string, max: number, work: Handler<null>) {
  return async (req: Request, ctx?: Ctx) => {
    try {
      if (!(await accountsOn())) return fail("off", 503);
      if (req.method !== "GET" && !sameOrigin(req)) return fail("origin", 403);
      if (limited(req, `account-${name}`, max, HOUR)) return fail("limit", 429);
      return await work(req, null, (await ctx?.params) ?? {});
    } catch (e) {
      complain(name, e);
      return fail("failed", 500);
    }
  };
}
export const open = guarded;
/** `proved`: only with a code or passkey from the last minutes, so a computer left signed in isn't enough. */
export const signedIn = (name: string, max: number, work: Handler<Session>, { proved = false } = {}) =>
  guarded(name, max, async (req, _, params) => {
    const s = await readSession();
    if (!s) return fail("signin", 401);
    if (proved && !s.proved) return fail("again", 403);
    return work(req, s, params);
  });

/** The body, if it's JSON and not bigger than anything we send. */
export async function json(req: Request, max = 100_000): Promise<unknown> {
  if (!req.headers.get("content-type")?.startsWith("application/json") || Number(req.headers.get("content-length") ?? 0) > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try { return JSON.parse(text); } catch { return null; }
}
