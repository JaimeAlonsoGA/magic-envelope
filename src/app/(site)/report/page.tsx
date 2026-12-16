import type { Metadata } from "next";
import { ReportEmail } from "@/components/stop-emails";
import { readReport } from "@/lib/email/reports.server";
import { isLang } from "@/lib/lang";

export const metadata: Metadata = { title: "Magic Envelope", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Where "Report it", in every email from a host, leads. */
export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { t, l } = await searchParams;
  return <ReportEmail token={typeof t === "string" && readReport(t) ? t : null} lang={typeof l === "string" && isLang(l) ? l : null} />;
}
