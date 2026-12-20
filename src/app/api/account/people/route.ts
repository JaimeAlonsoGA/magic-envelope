import { z } from "zod";
import { ready } from "@/lib/account/db.server";
import { readBook, saveBook } from "@/lib/account/people.server";
import { answer, fail, json, signedIn } from "@/lib/account/route.server";
import { BookData } from "@/lib/people-book";

const Body = z.object({ base: z.number().int().min(0), book: BookData });

/** The account's people, and its version. Before the table exists, there is just nobody yet. */
export const GET = signedIn("people", 1200, async (_req, s) => answer((await ready("0003_people")) ? await readBook(s.account) : { v: 0, book: { people: [], gone: {} }, off: true }));

/** Saves them, if nobody saved another version since `base`. */
export const PUT = signedIn("people-save", 1200, async (req, s) => {
  if (!(await ready("0003_people"))) return fail("off", 503);
  const body = Body.safeParse(await json(req, 1_000_000));
  if (!body.success) return fail("bad", 400);
  const r = await saveBook(s.account, body.data.base, body.data.book);
  return answer(r, "error" in r ? 409 : 200);
});
