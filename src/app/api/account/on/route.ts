import { accountsOn } from "@/lib/account/session.server";

/** Can letters be saved to an email here? The same for everybody, so the CDN answers most of the time. */
export async function GET() {
  const on = await accountsOn();
  return Response.json({ on }, { headers: { "cache-control": `public, max-age=60, s-maxage=${on ? 3600 : 60}` } });
}
