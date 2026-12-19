import { address } from "@/lib/email/safe";
import { provider } from "@/lib/email/provider.server";
import { trouble } from "@/lib/email/sending.server";

/** The email provider's webhook: addresses that bounced or complained are never written to again. */
export async function POST(req: Request) {
  const list = await provider()?.troubles(req).catch(() => null);
  if (!list) return new Response(null, { status: 401 });
  for (const t of list) for (const raw of t.to) {
    const to = address(raw.match(/<([^<>]+)>\s*$/)?.[1] ?? raw);
    if (to) await trouble(to, t.why, t.tags);
  }
  return new Response(null, { status: 200 });
}
