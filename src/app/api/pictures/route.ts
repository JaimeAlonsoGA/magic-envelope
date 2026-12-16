import { z } from "zod";
import { limited } from "@/lib/ratelimit.server";
import { browserOf, keepImages } from "@/lib/store.server";

const Body = z.object({ names: z.array(z.string().max(100)).min(1).max(200) });

/** A browser still has drafts with these pictures, which no letter uses yet: they aren't cleared for now. */
export async function POST(req: Request) {
  if (limited(req, "pictures", 20, 60 * 60 * 1000)) return new Response(null, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  await keepImages(body.data.names, browserOf(req));
  return new Response(null, { status: 204 });
}
