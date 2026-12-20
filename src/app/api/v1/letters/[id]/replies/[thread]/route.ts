import { ApiError, answerReply, apiError } from "@/lib/api.server";
import { limited, networkOf } from "@/lib/ratelimit.server";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, authorization", "access-control-allow-methods": "POST, OPTIONS" };
export const OPTIONS = () => new Response(null, { headers: CORS });

/**
 * The owner answers one letter written back, with the letter's edit key: { text, name, email?, phone? }. Returns
 * { ok, notified: "email" | null, whatsapp? }: whether the guest was emailed, and a wa.me link to send them.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/v1/letters/[id]/replies/[thread]">) {
  if (limited(req, "api-update", 120, 60 * 60 * 1000)) return Response.json({ error: { code: "rate_limited" } }, { status: 429, headers: CORS });
  try {
    const { id, thread } = await ctx.params;
    const out = await answerReply(id, req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "", thread, await req.json().catch(() => { throw new ApiError(400, "invalid_json", "The body isn't JSON."); }), networkOf(req));
    if (!out) throw new ApiError(403, "forbidden", "Unknown letter or wrong edit key.");
    return Response.json(out, { headers: { ...CORS, "cache-control": "no-store" } });
  } catch (e) {
    const r = apiError(e);
    for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v);
    return r;
  }
}
