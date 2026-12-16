import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OccasionLanding } from "@/components/occasion-landing";
import { PAGED, langsOf, occasionPath } from "@/lib/paths";
import { languageAlternates, occasionCopy, pageMeta } from "@/lib/seo";

export const dynamicParams = false;
export const revalidate = 86400; // the examples' dates stay in the future
export const generateStaticParams = () => PAGED.map((kind) => ({ kind }));

const occasion = (k: string) => PAGED.find((x) => x === k) ?? null;

export async function generateMetadata({ params }: PageProps<"/for/[kind]">): Promise<Metadata> {
  const k = occasion((await params).kind);
  return k ? pageMeta("en", occasionCopy("en", k), languageAlternates((l) => occasionPath(l, k), "en", langsOf(k))) : {};
}

/** English occasion landing pages (the other languages live under /<lang>/<slug>). */
export default async function OccasionPage({ params }: PageProps<"/for/[kind]">) {
  const k = occasion((await params).kind);
  if (!k) notFound();
  return <OccasionLanding kind={k} lang="en" />;
}
