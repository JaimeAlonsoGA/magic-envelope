import { accountsOn, googleHere } from "@/lib/account/session.server";
import { provider } from "@/lib/email/provider.server";

/** Can letters be saved to an account here, and how does one get in? The same for everybody, so the CDN answers most of the time. */
export async function GET(req: Request) {
  const on = await accountsOn(), google = on && (await googleHere(req));
  return Response.json({ on, google, code: on && !!provider() }, { headers: { "cache-control": `public, max-age=60, s-maxage=${on ? 3600 : 60}` } });
}
