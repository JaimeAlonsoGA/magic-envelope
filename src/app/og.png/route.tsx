import { siteImage } from "@/lib/og.server";

export const dynamic = "force-static";

export function GET() {
  return siteImage("en");
}
