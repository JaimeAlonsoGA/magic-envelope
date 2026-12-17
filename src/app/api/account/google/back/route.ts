import { STATE, back } from "@/lib/account/google.server";
import { fromGoogle } from "@/lib/account/google-id.server";
import { complain } from "@/lib/account/http.server";
import { googleOn } from "@/lib/account/session.server";
import { limited } from "@/lib/ratelimit.server";

/**
 * Where Google sends people back: the one address written in its console. It always answers with a page of ours, the
 * one they were on, and that page finishes (../finish). `.no`: they changed their mind.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, state = q.get("state") ?? "", code = q.get("code");
  let to = "/", sign = "";
  try {
    if (STATE.test(state) && !limited(req, "account-google-back", 60, 3600_000) && (await googleOn())) {
      const good = !!code && code.length < 2000 && !q.has("error") && fromGoogle(q.get("iss"));
      to = await back(state, good ? code : null);
      sign = `#google=${state}${q.get("error") === "access_denied" ? ".no" : ""}`;
    }
  } catch (e) {
    complain("google-back", e);
    if (STATE.test(state)) sign = `#google=${state}`;
  }
  return new Response(null, { status: 303, headers: { location: to + sign, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
