import { after } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/account/http.server";
import { answer, done, fail, json } from "@/lib/account/route.server";
import { asksReply, hostWhatsApp } from "@/lib/blocks";
import { answerLink, tellOwner, tellReported } from "@/lib/email/notice.server";
import { address } from "@/lib/email/safe";
import { marksOf } from "@/lib/email/secret.server";
import { ReplyInput, type ReplyLetter } from "@/lib/model";
import { limited, networkOf } from "@/lib/ratelimit.server";
import { READ_KEY, TOKEN, askToHear, newKey, readWithKey, readWithToken, repliesOn, reportReply, saveReply, stoppedFor } from "@/lib/replies.server";
import { loadPublished } from "@/lib/store.server";

const HOUR = 3600_000;
const id = z.string().regex(/^[\w-]{6,32}$/), token = z.string().regex(TOKEN), readKey = z.string().regex(READ_KEY);
const Body = ReplyInput.extend({
  id,
  token: token.optional(),
  k: readKey.optional(), // instead of a token: a key from a notice that lets the guest write
  g: z.string().regex(/^[\w-]{4,16}$/).optional(), // a personal link
  also: z.array(z.string().regex(/^[\w-]{4,16}$/)).max(20).optional(), // without one: the personal links used in that browser, see `stoppedFor`
  n: z.number().int().min(0).max(100), // how many letters this exchange had for them
});

/**
 * Somebody answers a letter with another. Having its link is enough; what comes back says only that it arrived, and,
 * when the letter answers on WhatsApp, a link to tell its owner there (`link`: it opens this exchange, for them).
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "reply", 20, HOUR) || limited(req, "reply-day", 60, 24 * HOUR)) return fail("rate", 429);
  const body = Body.safeParse(await json(req, 50_000));
  if (!body.success) return fail("bad", 400);
  const { id, g, also, token, k, n, ...input } = body.data;
  if (!token === !k) return fail("bad", 400);
  const letter = await loadPublished(id, g);
  if (!letter) return fail("gone", 404);
  if (!repliesOn() || letter.closed || !asksReply(letter.card) || (await stoppedFor(id, letter.guestId, also))) return fail("closed", 409);
  const { result, tell, thread } = await saveReply(id, letter.card, letter.guestId ?? null, k ? { readKey: k } : { token: token! }, n, input, await marksOf(`reply:${id}`, req));
  if (result !== "ok" || !thread) return fail(result, result === "gone" ? 404 : 409);
  const net = networkOf(req);
  if (tell) after(() => tellOwner(id, letter.card, thread, net));
  const key = hostWhatsApp(letter.card) && (await newKey(id, thread, "host"));
  return key ? answer({ link: answerLink(id, key) }) : done();
}

/**
 * Their own exchange, with the token only their browser has, or a key from a notice. Either is in a header, so it's
 * in no address and no log. `me`: whose side that is; `write`: they can answer with it.
 */
async function mine(req: Request): Promise<{ id: string; thread: string; me: "guest" | "host"; write: boolean; who: { token: string } | { readKey: string }; letters: ReplyLetter[] } | null> {
  const q = z.object({ id, token: token.optional(), k: readKey.optional() }).safeParse({ id: new URL(req.url).searchParams.get("id"), token: req.headers.get("x-reply-token") ?? undefined, k: req.headers.get("x-reply-key") ?? undefined });
  if (!q.success || !q.data.token === !q.data.k || !repliesOn() || !(await loadPublished(q.data.id))) return null;
  if (q.data.k) {
    const t = await readWithKey(q.data.id, q.data.k);
    return t && { id: q.data.id, thread: t.thread, me: t.me, write: t.write, who: { readKey: q.data.k }, letters: t.letters };
  }
  const t = await readWithToken(q.data.id, q.data.token!);
  return t && { id: q.data.id, thread: t.thread, me: "guest", write: true, who: { token: q.data.token! }, letters: t.letters };
}

export async function GET(req: Request) {
  if (limited(req, "reply-read", 240, HOUR)) return fail("rate", 429);
  const t = await mine(req);
  return t ? answer({ letters: t.letters, me: t.me, write: t.write, ...(t.me === "host" ? { thread: t.thread } : {}) }) : fail("gone", 404);
}

/** The guest leaves an address to hear back. Kept sealed with the exchange, and it goes with it. */
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "reply-ask", 10, HOUR)) return fail("rate", 429);
  const email = address(z.object({ email: z.string().max(254) }).safeParse(await json(req, 2_000)).data?.email);
  if (!email) return fail("bad", 400);
  const t = await mine(req);
  if (!t || t.me !== "guest" || !t.write || !(await askToHear(t.id, t.who, email))) return fail("gone", 404);
  return done();
}

/** They report what the owner answered them. */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "reply-report", 30, HOUR)) return fail("rate", 429);
  const t = await mine(req);
  if (!t || !(await reportReply(t.id, t.thread, t.me))) return fail("gone", 404);
  const net = networkOf(req);
  after(() => tellReported(t.id, t.thread, net));
  return done();
}
