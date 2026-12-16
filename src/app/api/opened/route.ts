import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { sameOrigin } from "@/lib/account/http.server";
import { done, fail, json } from "@/lib/account/route.server";
import { limited } from "@/lib/ratelimit.server";
import { noteOpened } from "@/lib/replies.server";
import { OWNER, loadPublished } from "@/lib/store.server";

const Body = z.object({ id: z.string().regex(/^[\w-]{6,32}$/), g: z.string().regex(/^[\w-]{4,16}$/).optional() });

/**
 * Somebody opened the envelope. The page says so when they do it, never when it loads, so previews and bots that only
 * fetch it don't count. Nothing about them comes with it or is kept.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("origin", 403);
  if (limited(req, "opened", 300, 3600_000)) return fail("rate", 429);
  const body = Body.safeParse(await json(req, 1000));
  if (!body.success) return fail("bad", 400);
  const { id, g } = body.data, letter = await loadPublished(id, g);
  if (!letter) return fail("gone", 404);
  if ((await proofOf(req, id, "")) !== OWNER) await noteOpened(id, letter.guestId ?? null);
  return done();
}
