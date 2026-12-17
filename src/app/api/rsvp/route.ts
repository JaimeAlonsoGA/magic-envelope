import { z } from "zod";
import { asksRsvp } from "@/lib/blocks";
import { RsvpName } from "@/lib/model";
import { connectionMark } from "@/lib/email/secret.server";
import { connectionOf, limited, networkOf } from "@/lib/ratelimit.server";
import { RSVP_ANSWERS, loadPublished, saveRsvp } from "@/lib/store.server";

const Body = z.object({
  id: z.string().regex(/^[\w-]{6,32}$/),
  g: z.string().regex(/^[\w-]{4,16}$/).optional(), // a personal link: we know who it is
  answer: z.enum(RSVP_ANSWERS),
  name: RsvpName.optional(), // the shared link: who they say they are
  device: z.string().regex(/^[a-z0-9]{10,20}$/).optional(), // lets this browser change its own answer
});

const fail = (error: string, status: number) => Response.json({ error }, { status });

/**
 * A guest answers on the letter; the host sees it on the invite page. The reply never says what anyone
 * answered, not even for the guest in `g`: a link can be forwarded.
 */
export async function POST(req: Request) {
  if (limited(req, "rsvp", 30, 60 * 60 * 1000)) return fail("rate", 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("bad", 400);
  const { id, g, answer, name, device } = parsed.data;
  const letter = await loadPublished(id, g);
  if (!letter) return fail("not_found", 404);
  if (!asksRsvp(letter.card)) return fail("closed", 409);
  // no name: pages opened before the shared link asked for one still count, as before
  const from = connectionOf(req), net = networkOf(req), mark = (c: string) => connectionMark(`rsvp:${id}`, c);
  const ok = await saveRsvp(id, letter.guestId ?? { name, device, from: await mark(from), net: net === from ? undefined : await mark(net) }, answer);
  return ok ? new Response(null, { status: 204 }) : fail("full", 409);
}
