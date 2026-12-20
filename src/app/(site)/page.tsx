import type { Metadata } from "next";
import { Home } from "@/components/home";
import { HomeExamples } from "@/components/home-examples";
import { LangProvider } from "@/lib/locale";
import { homePath } from "@/lib/paths";
import { languageAlternates, siteJsonLd } from "@/lib/seo";
import { ratingSummary } from "@/lib/store.server";

export const metadata: Metadata = { alternates: languageAlternates(homePath, "en") };
export const revalidate = 86400; // picks up new ratings once a day: each time is a query to the database

export default async function Page() {
  const rating = await ratingSummary().catch(() => undefined);
  return (
    <LangProvider lang="en">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd("en", rating)).replace(/</g, "\\u003c") }} />
      <Home rating={rating}><HomeExamples lang={"en"} /></Home>
    </LangProvider>
  );
}
