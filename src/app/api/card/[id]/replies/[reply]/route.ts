import { after } from "next/server";
import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { answer, done, fail, json } from "@/lib/account/route.server";
import { tellReported } from "@/lib/email/notice.server";
import { ReplyInput, type Card } from "@/lib/model";
import { limited, networkOf } from "@/lib/ratelimit.server";
import { THREAD, dropReply, readThread, repliesOn, reportReply, saveAnswer } from "@/lib/replies.server";
import { loadCardForEdit } from "@/lib/store.server";

type Ctx = RouteContext<"/api/card/[id]/replies/[reply]">;
const HOUR = 3600_000;

/** Only for the letter's owner: its edit key, or the account it is saved in. */
async function owned(req: Request, ctx: Ctx): Promise<{ id: string; reply: string; card: Card } | Response> {
  const { id, reply } = await ctx.params;
  if (limited(req, req.method === "GET" ? "reply-owner" : "reply-owner-do", req.method === "GET" ? 300 : 60, HOUR)) return fail("rate", 429);
  const card = await loadCardForEdit(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? ""));
  if (!card) return fail("forbidden", 403);
  return THREAD.test(reply) && repliesOn() ? { id, reply, card } : fail("gone", 404);
}

/** The letters of one exchange. */
export async function GET(req: Request, ctx: Ctx) {
  const o = await owned(req, ctx);
  if (o instanceof Response) return o;
  const t = await readThread(o.id, o.reply);
  return t ? answer(t) : fail("gone", 404);
}

const Body = ReplyInput.extend({ n: z.number().int().min(1).max(100) });
/** The owner answers back. */
export async function POST(req: Request, ctx: Ctx) {
  const o = await owned(req, ctx);
  if (o instanceof Response) return o;
  const body = Body.safeParse(await json(req, 50_000));
  if (!body.success) return fail("bad", 400);
  const { n, ...input } = body.data, result = await saveAnswer(o.id, o.card, o.reply, n, input);
  return result === "ok" ? done() : fail(result, result === "gone" ? 404 : 409);
}

/** They report it: we look at it (scripts/reports.mjs). */
export async function PUT(req: Request, ctx: Ctx) {
  const o = await owned(req, ctx);
  if (o instanceof Response) return o;
  if (!(await reportReply(o.id, o.reply, "host"))) return fail("gone", 404);
  const net = networkOf(req);
  after(() => tellReported(o.id, o.reply, net));
  return done();
}

/** The whole exchange goes, for both. */
export async function DELETE(req: Request, ctx: Ctx) {
  const o = await owned(req, ctx);
  if (o instanceof Response) return o;
  await dropReply(o.id, o.reply);
  return done();
}
