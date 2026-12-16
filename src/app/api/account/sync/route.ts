import { z } from "zod";
import { LETTER_ID } from "@/lib/account/letters";
import { changesSince } from "@/lib/account/letters.server";
import { answer, fail, json, signedIn } from "@/lib/account/route.server";

const Body = z.object({ known: z.record(z.string().regex(LETTER_ID), z.number().int()) });

/** What changed in the account since this browser last looked. It says which version it has of each letter. */
export const POST = signedIn("sync", 1200, async (req, s) => {
  const body = Body.safeParse(await json(req));
  return body.success ? answer(await changesSince(s.account, body.data.known)) : fail("bad", 400);
});
