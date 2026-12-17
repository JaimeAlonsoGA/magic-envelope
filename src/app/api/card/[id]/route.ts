import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { picturesOf } from "@/lib/pictures";
import { limited } from "@/lib/ratelimit.server";
import { listNotes, listOpened, listReplies, repliesOn } from "@/lib/replies.server";
import { rsvpSummary } from "@/lib/api.server";
import { browserOf, closedLinks, deleteCard, loadCardForEdit, loadGuests, opened as openedBy, OWNER, wasKey } from "@/lib/store.server";

const Body = z.object({ keep: z.array(z.string().max(100)).max(500).catch([]) }).catch({ keep: [] });

/** Returns a card, its guest list, their answers, the letters they wrote back and who opened it, only to its owner: the edit key, or the account it is saved in. */
export async function GET(req: Request, ctx: RouteContext<"/api/card/[id]">) {
  // the invite page reads answers here each time the host comes back to it
  if (limited(req, "card-read", 240, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const { id } = await ctx.params;
  const key = req.headers.get("x-edit-key") ?? "", proof = await proofOf(req, id, key);
  const card = await loadCardForEdit(id, proof);
  // a new edit link was made somewhere else: this device has the one from before
  const old = (!card || proof === OWNER) && (await wasKey(id, key));
  if (!card) return Response.json({ error: old ? "old" : "forbidden" }, { status: 403 });
  const who = browserOf(req);
  if (who) await openedBy(id, picturesOf(card), who).catch((e) => console.error("pictures:", (e as Error)?.name));
  const guests = (await loadGuests(id)) ?? [];
  // what can't be read (another secret, a broken record) doesn't take the answers with it
  const soft = <T,>(work: Promise<T>, none: T) => work.catch((e) => { console.error("replies:", (e as Error)?.name); return none; });
  const [notes, replies, opened, closed] = await Promise.all([
    repliesOn() ? soft(listNotes(id), new Map<string, string[]>()) : undefined, repliesOn() ? soft(listReplies(id), null) : [], soft(listOpened(id, guests), null), closedLinks(id),
  ]);
  return Response.json({ card, guests, rsvps: await rsvpSummary(id, guests, notes), replies, opened, closed, ...(old ? { old } : {}) }, { headers: { "cache-control": "no-store" } });
}

/** Unpublish for good (deleting a published letter from the app). Optional body: { keep }, pictures that other drafts in that browser still show. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/card/[id]">) {
  if (limited(req, "card", 30, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const { id } = await ctx.params, { keep } = Body.parse(await req.json().catch(() => ({})));
  const ok = await deleteCard(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? ""), keep, browserOf(req));
  return ok ? new Response(null, { status: 204 }) : Response.json({ error: "forbidden" }, { status: 403 });
}
