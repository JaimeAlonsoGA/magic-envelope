import { z } from "zod";
import { Content, LETTER_ID } from "@/lib/account/letters";
import { remove, save } from "@/lib/account/letters.server";
import { answer, done, fail, json, signedIn } from "@/lib/account/route.server";

const Body = z.object({ base: z.number().int().min(0), letter: Content, key: z.string().max(64).default("") });

/** Saves a letter, if nobody saved another version since the one it started from. */
export const PUT = signedIn("save", 1200, async (req, s, { id }) => {
  const body = LETTER_ID.test(id) ? Body.safeParse(await json(req, 4_000_000)) : null;
  if (!body?.success) return fail("bad", 400);
  const r = await save(s.account, id, body.data.base, body.data.letter, body.data.key);
  return answer(r, "error" in r ? 409 : 200);
});

/** Deletes it for good, with its link. */
export const DELETE = signedIn("remove", 120, async (_req, s, { id }) => {
  if (LETTER_ID.test(id)) await remove(s.account, id);
  return done();
});
