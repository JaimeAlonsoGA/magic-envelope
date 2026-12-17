import { z } from "zod";
import { browserId } from "@/lib/account/http.server";
import { provider } from "@/lib/email/provider.server";
import { address } from "@/lib/email/safe";
import { personOf } from "@/lib/email/secret.server";
import { sendCode, stopped, usedUp } from "@/lib/email/sending.server";
import { LANGS } from "@/lib/model";
import { ipOf, limited } from "@/lib/ratelimit.server";
import { newCode } from "@/lib/verify.server";

const Body = z.object({ email: z.string().max(254), lang: z.enum(LANGS).default("en"), purpose: z.literal("send").default("send") });
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Emails a six-digit code to prove an address is the host's, to send emails and nothing else. */
export async function POST(req: Request) {
  if (!provider()) return fail("off", 503);
  if (limited(req, "email-code", 12, 60 * 60 * 1000)) return fail("limit", 429);
  const body = Body.safeParse(await req.json().catch(() => null));
  const email = body.success ? address(body.data.email) : null;
  if (!body.success || !email) return fail("bad", 400);
  if (await stopped(personOf(email))) return fail("unreachable", 409);
  if (await usedUp("send", ipOf(req))) return fail("full", 429);
  const c = await newCode("send", email, { browser: await browserId(), ip: ipOf(req) });
  if ("error" in c) return fail(c.error, 429);
  const r = await sendCode(email, c.code, body.data.lang, ipOf(req), "send");
  return r === "sent" ? new Response(null, { status: 204 }) : fail(r, r === "full" ? 429 : r === "unreachable" ? 409 : 502);
}
