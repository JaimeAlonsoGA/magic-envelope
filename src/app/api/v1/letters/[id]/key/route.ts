import { ApiError, apiError, newEditKey } from "@/lib/api.server";
import { limited } from "@/lib/ratelimit.server";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS" };
export const OPTIONS = () => new Response(null, { headers: CORS });

/** Makes a new edit key and turns off the one used to ask for it. Guests' links don't change. Optional body: { newKey }, chosen by the caller, so a retry after a lost answer is safe. */
export async function POST(req: Request, ctx: RouteContext<"/api/v1/letters/[id]/key">) {
  if (limited(req, "api-update", 120, 60 * 60 * 1000)) return Response.json({ error: { code: "rate_limited" } }, { status: 429, headers: CORS });
  try {
    const key = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
    const out = await newEditKey((await ctx.params).id, key, await req.json().catch(() => ({})));
    if (!out) throw new ApiError(403, "forbidden", "Unknown letter or wrong edit key.");
    return Response.json(out, { headers: CORS });
  } catch (e) {
    return apiError(e);
  }
}
