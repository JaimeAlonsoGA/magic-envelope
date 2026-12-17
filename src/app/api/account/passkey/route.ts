import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { linkWaiting } from "@/lib/account/google.server";
import { add, openWith, removePasskey } from "@/lib/account/passkeys.server";
import { answer, done, fail, json, open, signedIn } from "@/lib/account/route.server";
import { openSession } from "@/lib/account/session.server";

/** Signs in with a passkey. */
export const POST = open("passkey-enter", 60, async (req) => {
  const account = await openWith(req, (await json(req)) as AuthenticationResponseJSON);
  if (!account) return fail("passkey", 403);
  await linkWaiting(new URL(req.url).searchParams.get("google"), account);
  await openSession(account);
  return answer({ fresh: false });
});

/** Adds one to the account. */
export const PUT = signedIn("passkey-add", 30, async (req, s) =>
  ((await add(req, s.account, (await json(req)) as RegistrationResponseJSON)) ? done() : fail("passkey", 400)), { proved: true });

export const DELETE = signedIn("passkey-remove", 30, async (req, s) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return fail("bad", 400);
  await removePasskey(s.account, id);
  return done();
});
