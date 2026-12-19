import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OccasionLanding } from "@/components/occasion-landing";
import { OccasionsIndex } from "@/components/occasions-index";
import { PrivacyPage } from "@/components/privacy-page";
import { StylesGallery } from "@/components/styles-gallery";
import { LANGS, type Lang } from "@/lib/model";
import { AROUND } from "@/lib/pages/site";
import { galleryPath, indexPath, kindFromSlug, langsOf, occasionPath, pagedIn, privacyPath } from "@/lib/paths";
import { languageAlternates, occasionCopy, pageMeta, privacyMeta } from "@/lib/seo";

type Local = Exclude<Lang, "en">;
const LOCAL = LANGS.filter((l): l is Local => l !== "en");
const slugOf = (path: string) => path.split("/")[2];

export const dynamicParams = false;
export const revalidate = 86400; // the examples' dates stay in the future
export const generateStaticParams = () =>
  LOCAL.flatMap((lang) => [indexPath(lang), galleryPath(lang), privacyPath(lang), ...pagedIn(lang).map((k) => occasionPath(lang, k))].map((path) => ({ lang, slug: slugOf(path) })));

async function resolve(params: Promise<{ lang: string; slug: string }>) {
  const { lang, slug } = await params;
  const l = LOCAL.find((x) => x === lang);
  if (!l) return null;
  if (slug === slugOf(indexPath(l))) return { lang: l, page: "index" as const };
  if (slug === slugOf(galleryPath(l))) return { lang: l, page: "gallery" as const };
  if (slug === slugOf(privacyPath(l))) return { lang: l, page: "privacy" as const };
  const kind = kindFromSlug(l, slug);
  return kind ? { lang: l, page: kind } : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[slug]">): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  const { lang, page } = r;
  if (page === "index") return pageMeta(lang, AROUND[lang].index, languageAlternates(indexPath, lang));
  if (page === "gallery") return pageMeta(lang, AROUND[lang].gallery, languageAlternates(galleryPath, lang));
  if (page === "privacy") return privacyMeta(lang);
  return pageMeta(lang, occasionCopy(lang, page), languageAlternates((l) => occasionPath(l, page), lang, langsOf(page)));
}

/** Occasion pages, the list of them, the styles and privacy, in Spanish, French, Portuguese, Italian and German, at native addresses. */
export default async function LocalPage({ params }: PageProps<"/[lang]/[slug]">) {
  const r = await resolve(params);
  if (!r) notFound();
  if (r.page === "index") return <OccasionsIndex lang={r.lang} />;
  if (r.page === "gallery") return <StylesGallery lang={r.lang} />;
  if (r.page === "privacy") return <PrivacyPage lang={r.lang} />;
  return <OccasionLanding kind={r.page} lang={r.lang} />;
}
