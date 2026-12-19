import { z } from "zod";
import { newKey, proofOf } from "@/lib/account/access.server";
import { limited } from "@/lib/ratelimit.server";
import { isNewKey } from "@/lib/store.server";

const Body = z.object({ key: z.string().refine(isNewKey) });

/**
 * A new edit link, for its owner; the one from before stops working. The browser makes the key and keeps it before
 * asking, so an answer that never arrives doesn't leave the host without a way in. "account": it's saved in one, and
 * only that account can.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/card/[id]/key">) {
  if (limited(req, "card-key", 20, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad" }, { status: 400 });
  const { id } = await ctx.params;
  const made = await newKey(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? ""), body.data.key).catch((e) => { console.error("new key:", (e as { code?: string }).code ?? (e as Error)?.name); });
  if (made === undefined) return Response.json({ error: "failed" }, { status: 503 });
  if (made === "account") return Response.json({ error: "account" }, { status: 409 });
  return made ? new Response(null, { status: 204 }) : Response.json({ error: "forbidden" }, { status: 403 });
}
