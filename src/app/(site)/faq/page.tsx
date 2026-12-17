import type { Metadata } from "next";
import { FaqPage } from "@/components/faq-page";
import { FAQ } from "@/lib/faq";
import { faqPath } from "@/lib/paths";
import { languageAlternates, ogImage } from "@/lib/seo";

export const metadata: Metadata = {
  title: FAQ.en.title,
  description: FAQ.en.intro,
  alternates: languageAlternates(faqPath, "en"),
  openGraph: { type: "website", siteName: "Magic Envelope", title: FAQ.en.title, description: FAQ.en.intro, url: "/faq", images: [ogImage("en")] },
};

export default function Page() {
  return <FaqPage lang="en" />;
}
