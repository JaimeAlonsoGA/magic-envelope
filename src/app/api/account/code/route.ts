import { z } from "zod";
import { done, fail, json, open } from "@/lib/account/route.server";
import { address } from "@/lib/email/safe";
import { personOf } from "@/lib/email/secret.server";
import { sendCode, stopped } from "@/lib/email/sending.server";
import { LANGS } from "@/lib/model";
import { ipOf } from "@/lib/ratelimit.server";
import { newCode } from "@/lib/verify.server";

const Body = z.object({ email: z.string().max(254), lang: z.enum(LANGS).default("en") });

/** Emails a code to get in. It answers the same whether the address has an account or not. */
export const POST = open("code", 12, async (req) => {
  const body = Body.safeParse(await json(req));
  const email = body.success ? address(body.data.email) : null;
  if (!body.success || !email) return fail("bad", 400);
  if (await stopped(personOf(email))) return fail("unreachable", 409);
  const c = await newCode("account", email);
  if ("error" in c) return fail(c.error, 429);
  const r = await sendCode(email, c.code, body.data.lang, ipOf(req), "account");
  return r === "sent" ? done() : fail(r, r === "full" ? 429 : r === "unreachable" ? 409 : 502);
});
