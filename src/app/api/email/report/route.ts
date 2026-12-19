import { readReport } from "@/lib/email/reports.server";
import { reportFrom } from "@/lib/email/sending.server";
import { limited } from "@/lib/ratelimit.server";

/** Whoever got an email from a host says that it shouldn't have been sent. The link in that email is what lets them. */
export async function POST(req: Request) {
  if (limited(req, "email-report", 30, 60 * 60 * 1000)) return new Response(null, { status: 429 });
  const about = readReport(new URL(req.url).searchParams.get("t"));
  if (!about) return new Response(null, { status: 400 });
  await reportFrom(about);
  return new Response(null, { status: 204 });
}
