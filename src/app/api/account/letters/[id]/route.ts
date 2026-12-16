import { z } from "zod";
import { Content, LETTER_ID } from "@/lib/account/letters";
import { remove, save } from "@/lib/account/letters.server";
import { browserOf } from "@/lib/store.server";
import { answer, done, fail, json, signedIn } from "@/lib/account/route.server";

const Body = z.object({ base: z.number().int().min(0), letter: Content, key: z.string().max(64).default("") });
/** `keep`: pictures that other drafts in that browser still show. */
const Gone = z.object({ keep: z.array(z.string().max(100)).max(500).catch([]) }).catch({ keep: [] });

/** Saves a letter, if nobody saved another version since the one it started from. */
export const PUT = signedIn("save", 1200, async (req, s, { id }) => {
  const body = LETTER_ID.test(id) ? Body.safeParse(await json(req, 4_000_000)) : null;
  if (!body?.success) return fail("bad", 400);
  const r = await save(s.account, id, body.data.base, body.data.letter, body.data.key, browserOf(req));
  return answer(r, "error" in r ? 409 : 200);
});

/** Deletes it for good, with its link. */
export const DELETE = signedIn("remove", 120, async (req, s, { id }) => {
  const { keep } = Gone.parse(await json(req));
  if (LETTER_ID.test(id)) await remove(s.account, id, keep, browserOf(req));
  return done();
});
