import { after } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/account/http.server";
import { answer, done, fail, json } from "@/lib/account/route.server";
import { asksReply } from "@/lib/blocks";
import { tellOwner, tellReported } from "@/lib/email/notice.server";
import { marksOf } from "@/lib/email/secret.server";
import { ReplyInput } from "@/lib/model";
import { limited, networkOf } from "@/lib/ratelimit.server";
import { TOKEN, readWithToken, repliesOn, reportReply, saveReply, stoppedFor } from "@/lib/replies.server";
import { loadPublished } from "@/lib/store.server";

const HOUR = 3600_000;
const id = z.string().regex(/^[\w-]{6,32}$/), token = z.string().regex(TOKEN);
const Body = ReplyInput.extend({
  id, token,
  g: z.string().regex(/^[\w-]{4,16}$/).optional(), // a personal link
  also: z.array(z.string().regex(/^[\w-]{4,16}$/)).max(20).optional(), // without one: the personal links used in that browser, see `stoppedFor`
  n: z.number().int().min(0).max(100), // how many letters this exchange had for them
});

/** Somebody answers a letter with another. Having its link is enough; what comes back says only that it arrived. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "reply", 20, HOUR) || limited(req, "reply-day", 60, 24 * HOUR)) return fail("rate", 429);
  const body = Body.safeParse(await json(req, 50_000));
  if (!body.success) return fail("bad", 400);
  const { id, g, also, token, n, ...input } = body.data;
  const letter = await loadPublished(id, g);
  if (!letter) return fail("gone", 404);
  if (!repliesOn() || letter.closed || !asksReply(letter.card) || (await stoppedFor(id, letter.guestId, also))) return fail("closed", 409);
  const { result, tell } = await saveReply(id, letter.card, letter.guestId ?? null, token, n, input, await marksOf(`reply:${id}`, req));
  if (result !== "ok") return fail(result, result === "gone" ? 404 : 409);
  if (tell) after(() => tellOwner(id, letter.card, networkOf(req)));
  return done();
}

/** Their own exchange, with the token only their browser has. It's in a header, so it's in no address and no log. */
async function mine(req: Request) {
  const q = z.object({ id, token }).safeParse({ id: new URL(req.url).searchParams.get("id"), token: req.headers.get("x-reply-token") });
  if (!q.success || !repliesOn() || !(await loadPublished(q.data.id))) return null;
  const t = await readWithToken(q.data.id, q.data.token);
  return t && { id: q.data.id, ...t };
}

export async function GET(req: Request) {
  if (limited(req, "reply-read", 240, HOUR)) return fail("rate", 429);
  const t = await mine(req);
  return t ? answer({ letters: t.letters }) : fail("gone", 404);
}

/** They report what the owner answered them. */
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "reply-report", 30, HOUR)) return fail("rate", 429);
  const t = await mine(req);
  if (!t || !(await reportReply(t.id, t.thread, "guest"))) return fail("gone", 404);
  const net = networkOf(req);
  after(() => tellReported(t.id, t.thread, net));
  return done();
}
