import { ApiError, apiError, clearSharedAnswers } from "@/lib/api.server";
import { limited } from "@/lib/ratelimit.server";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "DELETE, OPTIONS" };
export const OPTIONS = () => new Response(null, { headers: CORS });

/** Deletes every answer left on the shared link. The ones from each guest's own link stay. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/v1/letters/[id]/rsvps">) {
  if (limited(req, "api-update", 120, 60 * 60 * 1000)) return Response.json({ error: { code: "rate_limited" } }, { status: 429, headers: CORS });
  try {
    const key = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
    const out = await clearSharedAnswers((await ctx.params).id, key);
    if (!out) throw new ApiError(403, "forbidden", "Unknown letter or wrong edit key.");
    return Response.json(out, { headers: CORS });
  } catch (e) {
    return apiError(e);
  }
}
