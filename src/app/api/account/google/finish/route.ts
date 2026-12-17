import { z } from "zod";
import { STATE, finish } from "@/lib/account/google.server";
import { answer, fail, json, open } from "@/lib/account/route.server";
import { googleHere, openSession, readSession } from "@/lib/account/session.server";

const Body = z.object({ state: z.string().regex(STATE) });

/** The page they came back to asks to get in. It works once, and only in the browser that went to Google. */
export const POST = open("google-finish", 40, async (req) => {
  const body = Body.safeParse(await json(req));
  if (!body.success) return fail("bad", 400);
  if (!(await googleHere(req))) return fail("off", 503);
  const r = await finish(body.data.state, (await readSession())?.account ?? null);
  if (r === "no") return fail("google", 403);
  if (r === "other") return fail("other", 403);
  // only whoever has that Google account gets to know
  if ("code" in r) return answer({ error: "code", email: r.code }, 409);
  await openSession(r.in);
  return answer({ fresh: r.fresh });
});
