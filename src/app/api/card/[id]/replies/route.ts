import { proofOf } from "@/lib/account/access.server";
import { answer, fail } from "@/lib/account/route.server";
import { limited } from "@/lib/ratelimit.server";
import { repliesOn, replyStatus } from "@/lib/replies.server";
import { loadCardForEdit } from "@/lib/store.server";

/**
 * For "1 new letter" on the editor and the home page: when each guest last wrote and who wrote last, nothing opened.
 * Only for the owner: its edit key, or the account it is saved in.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/card/[id]/replies">) {
  if (limited(req, "reply-status", 600, 3600_000)) return fail("rate", 429);
  const { id } = await ctx.params;
  if (!(await loadCardForEdit(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? "")))) return fail("forbidden", 403);
  return answer({ letters: repliesOn() ? await replyStatus(id) : [] });
}
