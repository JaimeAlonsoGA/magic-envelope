import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { asksRsvp, hasContent } from "@/lib/blocks";
import { provider } from "@/lib/email/provider.server";
import { address, hostName } from "@/lib/email/safe";
import { hostBlocked } from "@/lib/email/reports.server";
import { hostId, leftToday, sendToGuests } from "@/lib/email/sending.server";
import { ipOf, limited } from "@/lib/ratelimit.server";
import { isBlocked, loadCardForEdit, loadGuests } from "@/lib/store.server";
import { confirmed } from "@/lib/verify.server";

const Body = z.object({
  id: z.string().regex(/^[\w-]{6,32}$/),
  kind: z.enum(["invite", "remind"]),
  host: z.object({ name: z.string().max(200), email: z.string().max(254) }),
  // few per request: the browser asks again for the rest, so it can say how it's going
  guests: z.array(z.object({ id: z.string().regex(/^[\w-]{4,16}$/), email: z.string().max(254) })).min(1).max(20),
});
const fail = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Writes to guests of a letter. It takes its edit key, or the account it is saved in, and a confirmed address of the host's. The words are
 * ours and the guest's name and link come from the stored letter; only the addresses come with the request.
 */
export async function POST(req: Request) {
  if (!provider()) return fail("off", 503);
  if (limited(req, "email-send", 200, 60 * 60 * 1000)) return fail("limit", 429);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail("bad", 400);
  const { id, kind, guests } = body.data;
  const card = await loadCardForEdit(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? ""));
  if (!card) return fail("forbidden", 403);
  const email = address(body.data.host.email), name = hostName(body.data.host.name);
  if (!email || !(await confirmed("send", email, req.headers.get("x-host-pass") ?? ""))) return fail("confirm", 401);
  if (!name) return fail("name", 400);
  if ((await isBlocked(id)) || (await hostBlocked(hostId(email)))) return fail("blocked", 403);
  if (!hasContent(card)) return fail("empty", 409);
  if (kind === "remind" && !asksRsvp(card)) return fail("closed", 409);

  const to = guests.map((g) => ({ id: g.id, email: address(g.email) }));
  const good = to.filter((g): g is { id: string; email: string } => !!g.email);
  const results = {
    ...Object.fromEntries(to.filter((g) => !g.email).map((g) => [g.id, "unreachable"])),
    ...(await sendToGuests({ id, card, guests: (await loadGuests(id)) ?? [], kind, ip: ipOf(req), host: { name, address: email }, to: good })),
  };
  return Response.json({ results, left: await leftToday({ address: email, id, ip: ipOf(req) }) }, { headers: { "cache-control": "no-store" } });
}
