import type { Metadata } from "next";
import { Report } from "@/components/stop-emails";
import { readReport } from "@/lib/email/reports.server";
import { isLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Magic Envelope", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Where "Report it" leads: `t`, in every email from a host; `c`, on every letter. */
export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { t, c, l } = await searchParams;
  return <Report token={typeof t === "string" && readReport(t) ? t : null} letter={typeof c === "string" && /^[\w-]{6,32}$/.test(c) ? c : null} lang={typeof l === "string" && isLang(l) ? l : null} />;
}
