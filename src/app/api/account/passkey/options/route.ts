import { z } from "zod";
import { addOptions, openOptions } from "@/lib/account/passkeys.server";
import { answer, fail, json, open } from "@/lib/account/route.server";
import { readSession } from "@/lib/account/session.server";

/** What the device has to sign: to add a passkey to this account, or to get in with one. */
export const POST = open("passkey-ask", 60, async (req) => {
  const body = z.object({ to: z.enum(["add", "open"]) }).safeParse(await json(req));
  if (!body.success) return fail("bad", 400);
  if (body.data.to === "open") return answer(await openOptions(req));
  const s = await readSession();
  if (!s) return fail("signin", 401);
  if (!s.proved) return fail("again", 403);
  const options = await addOptions(req, s.account, s.email);
  return options ? answer(options) : fail("full", 409);
});
