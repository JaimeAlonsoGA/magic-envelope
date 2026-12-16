import { LETTER_ID } from "@/lib/account/letters";
import { lock } from "@/lib/account/letters.server";
import { answer, fail, signedIn } from "@/lib/account/route.server";

/** Turns off its edit links: from now on only the account can change it. */
export const POST = signedIn("lock", 60, async (_req, s, { id }) => {
  const r = LETTER_ID.test(id) ? await lock(s.account, id) : null;
  return r ? answer(r) : fail("gone", 404);
});
