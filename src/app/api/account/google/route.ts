import { z } from "zod";
import { ask } from "@/lib/account/google.server";
import { answer, fail, json, open } from "@/lib/account/route.server";
import { googleHere, readSession } from "@/lib/account/session.server";
import { LANGS } from "@/lib/model";

const Body = z.object({ back: z.string().max(200), lang: z.enum(LANGS).default("en"), /** Pick one, also if there is only one. */ choose: z.boolean().default(false), /** They're in, and have to show it's them. */ again: z.boolean().default(false) });

/** Where to go to continue with Google. The browser goes by itself: nothing of Google's is in our pages. */
export const POST = open("google", 40, async (req) => {
  const body = Body.safeParse(await json(req));
  if (!body.success) return fail("bad", 400);
  if (!(await googleHere(req))) return fail("off", 503);
  const { again, ...o } = body.data, s = again ? await readSession() : null;
  if (again && !s) return fail("signin", 401);
  return answer(await ask({ ...o, again: s?.account ?? null }));
});
