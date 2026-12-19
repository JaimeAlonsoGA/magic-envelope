import type { Metadata } from "next";
import { StopEmails } from "@/components/stop-emails";
import { personOfToken } from "@/lib/email/secret.server";
import { isLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Magic Envelope", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Where "Don't email me again" leads. Opening it changes nothing: it takes a tap. */
export default async function StopPage({ searchParams }: PageProps<"/stop">) {
  const { t, l } = await searchParams;
  const token = typeof t === "string" && personOfToken(t) ? t : null;
  return <StopEmails token={token} lang={typeof l === "string" && isLang(l) ? l : null} />;
}
