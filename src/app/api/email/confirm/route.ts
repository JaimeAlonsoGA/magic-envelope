import { z } from "zod";
import { getCookie } from "@/lib/account/http.server";
import { noteConfirmed } from "@/lib/account/session.server";
import { address } from "@/lib/email/safe";
import { limited } from "@/lib/ratelimit.server";
import { confirm } from "@/lib/verify.server";

const Body = z.object({ email: z.string().max(254), code: z.string().regex(/^\d{6}$/), purpose: z.literal("send").default("send") });

/** The code back, for a pass this browser keeps. */
export async function POST(req: Request) {
  if (limited(req, "email-confirm", 40, 60 * 60 * 1000)) return Response.json({ error: "limit" }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  const email = body.success ? address(body.data.email) : null;
  if (!body.success || !email) return Response.json({ error: "bad" }, { status: 400 });
  const r = await confirm("send", email, body.data.code, await getCookie("code"));
  if ("pass" in r) await noteConfirmed(email); // saving to this address now needs no second code
  return "pass" in r ? Response.json(r, { headers: { "cache-control": "no-store" } }) : Response.json(r, { status: 403 });
}
