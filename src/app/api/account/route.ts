import { closing, removeAccount } from "@/lib/account/letters.server";
import { cleanSoon, finishSoon } from "@/lib/cleanup.server";
import { db } from "@/lib/account/db.server";
import { complain, dropCookie } from "@/lib/account/http.server";
import { answer, done, fail, open, signedIn } from "@/lib/account/route.server";
import { closeSession, readSession, rotate } from "@/lib/account/session.server";
import { listPasskeys } from "@/lib/account/passkeys.server";

/**
 * Who this browser is signed in as. `?was=`: the account it remembers. If that one was deleted from somewhere else,
 * it says so, and the browser clears its copies.
 */
export const GET = open("read", 600, async (req) => {
  const s = await readSession();
  if (!s) {
    const was = new URL(req.url).searchParams.get("was") ?? "";
    const gone = /^[\w-]{21}$/.test(was) && (await (await db()).query("select 1 from gone where account_id = $1", [was])).length > 0;
    return gone ? fail("gone", 410) : fail("signin", 401);
  }
  if (s.old) {
    await rotate(s);
    cleanSoon();
  }
  return answer({ tag: s.account, email: s.email, proved: s.proved, passkeys: await listPasskeys(s.account) });
});

/**
 * Deletes everything: letters, links, guests, replies, pictures, passkeys, sessions and the account. From the first
 * moment nobody gets in. If something fails it goes on by itself, and the answer says so (202).
 */
export const DELETE = signedIn("delete", 20, async (_req, s) => {
  let left = false;
  try {
    await removeAccount(s.account);
  } catch (e) {
    if (!(await closing(s.account))) throw e; // it didn't even begin
    complain("delete", e);
    finishSoon(s.account);
    left = true;
  }
  await closeSession(null, false);
  await dropCookie("known");
  return left ? answer({ left }, 202) : done();
}, { proved: true });
