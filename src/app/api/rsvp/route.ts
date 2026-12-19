import { z } from "zod";
import { asksRsvp } from "@/lib/blocks";
import { NoteText, RsvpName } from "@/lib/model";
import { marksOf } from "@/lib/email/secret.server";
import { limited } from "@/lib/ratelimit.server";
import { repliesOn, saveNote, stoppedFor } from "@/lib/replies.server";
import { RSVP_ANSWERS, loadPublished, saveRsvp } from "@/lib/store.server";

const Body = z.object({
  id: z.string().regex(/^[\w-]{6,32}$/),
  g: z.string().regex(/^[\w-]{4,16}$/).optional(), // a personal link: we know who it is
  also: z.array(z.string().regex(/^[\w-]{4,16}$/)).max(20).optional(), // without one: the personal links used in that browser, see `stoppedFor`
  answer: z.enum(RSVP_ANSWERS),
  name: RsvpName.optional(), // the shared link: who they say they are
  device: z.string().regex(/^[a-z0-9]{10,20}$/).optional(), // lets this browser change its own answer, and its note
  note: z.union([z.literal(""), NoteText]).optional(), // a few words beside the answer; empty takes them away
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
  const { id, g, also, answer, name, device, note } = parsed.data;
  const letter = await loadPublished(id, g);
  if (!letter) return fail("not_found", 404);
  if (!asksRsvp(letter.card)) return fail("closed", 409);
  // no name: pages opened before the shared link asked for one still count, as before
  const marks = await marksOf(`rsvp:${id}`, req);
  const who = await saveRsvp(id, letter.guestId ?? { name, device, ...marks }, answer);
  if (who && note !== undefined && device) {
    // the answer is in; say it if the note can't be. Taking one away always works
    const taken = !note || (repliesOn() && !letter.closed && !(await stoppedFor(id, letter.guestId, also)));
    if (!taken || !(await saveNote(id, who, device, note, marks))) return fail("note", 409);
  }
  return who ? new Response(null, { status: 204 }) : fail("full", 409);
}
