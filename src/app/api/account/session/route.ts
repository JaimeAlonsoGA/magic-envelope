import { z } from "zod";
import { linkWaiting } from "@/lib/account/google.server";
import { removeAccount } from "@/lib/account/letters.server";
import { dropCookie, getCookie } from "@/lib/account/http.server";
import { answer, done, fail, json, open } from "@/lib/account/route.server";
import { closeSession, createAccount, findAccount, justConfirmed, openSession, readSession } from "@/lib/account/session.server";
import { address } from "@/lib/email/safe";
import { checkCode } from "@/lib/verify.server";

/** `code`: the one we emailed to get in. Without it: they confirmed this address a moment ago, to send. `google`: they chose a Google account first, and it opens this one from now on. */
const Body = z.object({ email: z.string().max(254), code: z.string().regex(/^\d{6}$/).optional(), google: z.string().max(60).optional() });

/** Signs in. The first time, that makes the account: there is no other way to sign up. */
export const POST = open("enter", 40, async (req) => {
  const body = Body.safeParse(await json(req));
  const email = body.success ? address(body.data.email) : null;
  if (!body.success || !email) return fail("bad", 400);

  if (!body.data.code) {
    // only to create: getting into what is already saved always takes a code of its own
    const id = (await justConfirmed(email)) ? await createAccount(email) : null;
    if (!id) return fail("code", 409);
    await openSession(id);
    await dropCookie("mail");
    return answer({ fresh: true });
  }

  const r = await checkCode("account", email, body.data.code, await getCookie("code"));
  if (r !== "ok") return fail(r, 403);
  const was = await findAccount(email);
  if (was?.deleting) await removeAccount(was.id); // it was asked to go: that comes first
  const made = was && !was.deleting ? null : await createAccount(email);
  const id = made ?? (await findAccount(email))?.id;
  if (!id) return fail("failed", 500);
  await linkWaiting(body.data.google, id);
  await openSession(id);
  return answer({ fresh: !!made });
});

/** Signs out here, or with `?all=1` everywhere; `?clear=1`: this browser isn't theirs, so it forgets them too. The cookie stops working at once, also for whoever copied it. */
export const DELETE = open("leave", 60, async (req) => {
  const q = new URL(req.url).searchParams;
  await closeSession(await readSession(), q.get("all") === "1");
  if (q.get("clear") === "1") await dropCookie("known");
  return done();
});
