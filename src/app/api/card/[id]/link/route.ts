import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { done, fail, json } from "@/lib/account/route.server";
import { SHARED_LINK } from "@/lib/model";
import { limited } from "@/lib/ratelimit.server";
import { closeLink, loadCardForEdit } from "@/lib/store.server";

const Body = z.object({ link: z.union([z.literal(SHARED_LINK), z.string().regex(/^[\w-]{4,16}$/)]), closed: z.boolean() });

/** Its owner takes no more letters or notes through one of its links, or takes them again. The letter still opens. */
export async function PUT(req: Request, ctx: RouteContext<"/api/card/[id]/link">) {
  if (limited(req, "reply-owner-do", 60, 3600_000)) return fail("rate", 429);
  const { id } = await ctx.params;
  if (!(await loadCardForEdit(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? "")))) return fail("forbidden", 403);
  const body = Body.safeParse(await json(req, 1000));
  if (!body.success) return fail("bad", 400);
  return (await closeLink(id, body.data.link, body.data.closed)) ? done() : fail("gone", 404);
}
