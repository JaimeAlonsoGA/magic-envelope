import { personOfToken } from "@/lib/email/secret.server";
import { resume, stop } from "@/lib/email/sending.server";
import { limited } from "@/lib/ratelimit.server";

/**
 * "Don't email me again", from any host. Mail apps post here by themselves (RFC 8058); people reach it from
 * /stop, which asks first, because scanners open every link in an email.
 */
export async function POST(req: Request) {
  if (limited(req, "email-stop", 60, 60 * 60 * 1000)) return new Response(null, { status: 429 });
  const q = new URL(req.url).searchParams, person = personOfToken(q.get("t"));
  if (!person) return new Response(null, { status: 400 });
  if (q.get("again") === "1") {
    await resume(person);
    return new Response(null, { status: 204 });
  }
  await stop(person, "asked");
  return new Response(null, { status: 200 });
}

export function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  return new Response(null, { status: 303, headers: { location: `/stop?t=${encodeURIComponent(t)}` } });
}
