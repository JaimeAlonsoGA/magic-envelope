import { proofOf } from "@/lib/account/access.server";
import { leftToday, sentStatus } from "@/lib/email/sending.server";
import { provider } from "@/lib/email/provider.server";
import { address } from "@/lib/email/safe";
import { ipOf, limited } from "@/lib/ratelimit.server";
import { loadCardForEdit } from "@/lib/store.server";

/**
 * Can we send email at all? And, for the owner of `?id=`, which guests were written to and how many more fit
 * today. Never an address: the store has none.
 */
export async function GET(req: Request) {
  if (limited(req, "email-status", 240, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const available = !!provider();
  const id = new URL(req.url).searchParams.get("id");
  const headers = { "cache-control": "no-store" };
  if (!id) return Response.json({ available }, { headers });
  if (!(await loadCardForEdit(id, await proofOf(req, id, req.headers.get("x-edit-key") ?? "")))) return Response.json({ error: "forbidden" }, { status: 403, headers });
  const host = address(req.headers.get("x-host-email") ?? undefined) ?? undefined;
  return Response.json({ available, guests: await sentStatus(id), left: await leftToday({ address: host, id, ip: ipOf(req) }) }, { headers });
}
