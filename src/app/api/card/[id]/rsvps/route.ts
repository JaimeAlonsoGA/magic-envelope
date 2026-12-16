import { proofOf } from "@/lib/account/access.server";
import { limited } from "@/lib/ratelimit.server";
import { clearShared } from "@/lib/store.server";

/** The host clears the answers left on the shared link. Those from each guest's own link stay. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/card/[id]/rsvps">) {
  if (limited(req, "card", 30, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const { id } = await ctx.params;
  const n = await clearShared(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? ""));
  return n === null ? Response.json({ error: "forbidden" }, { status: 403 }) : new Response(null, { status: 204 });
}
