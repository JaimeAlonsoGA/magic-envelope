import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Home } from "@/components/home";
import { HomeExamples } from "@/components/home-examples";
import { LangProvider } from "@/lib/locale";
import { LANGS, type Lang } from "@/lib/model";
import { homePath } from "@/lib/paths";
import { languageAlternates, ogImage, siteCopy, siteJsonLd } from "@/lib/seo";
import { ratingSummary } from "@/lib/store.server";

type Local = Exclude<Lang, "en">;
const LOCAL = LANGS.filter((l): l is Local => l !== "en");
const local = (l: string) => (LOCAL.includes(l as Local) ? (l as Local) : null);

export const dynamicParams = false;
export const revalidate = 86400; // picks up new ratings once a day: each time is a query to the database
export const generateStaticParams = () => LOCAL.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = local((await params).lang);
  if (!lang) return {};
  const c = siteCopy(lang);
  return {
    title: { absolute: c.title },
    description: c.description,
    alternates: languageAlternates(homePath, lang),
    openGraph: { type: "website", siteName: "Magic Envelope", title: c.title, description: c.description, url: homePath(lang), locale: lang, images: [ogImage(lang)] },
    twitter: { title: c.title, description: c.description, images: [ogImage(lang).url] },
  };
}

/** The home page in Spanish, French, Portuguese, Italian or German. */
export default async function LocalHome({ params }: PageProps<"/[lang]">) {
  const lang = local((await params).lang);
  if (!lang) notFound();
  const rating = await ratingSummary().catch(() => undefined);
  return (
    <LangProvider lang={lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(lang, rating)).replace(/</g, "\\u003c") }} />
      <Home rating={rating}><HomeExamples lang={lang} /></Home>
    </LangProvider>
  );
}
