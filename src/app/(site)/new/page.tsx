import type { Metadata } from "next";
import { Wizard, type Start } from "@/components/wizard";
import { KINDS, LANGS, type Kind, type Lang } from "@/lib/model";
import { STYLE_IDS, type StyleId } from "@/lib/styles";

export const metadata: Metadata = {
  title: "Create an invitation",
  description: "Pick an occasion and a style, or start from a blank page. Free, no account.",
  alternates: { canonical: "/new" },
  // client-rendered steps: nothing for a search result to show. The links on it are still followed.
  robots: { index: false, follow: true },
};

export default async function NewPage({ searchParams }: PageProps<"/new">) {
  const sp = await searchParams;
  const style = STYLE_IDS.includes(sp.style as StyleId) ? (sp.style as StyleId) : undefined;
  const kind: Start | undefined = sp.kind === "blank" ? "blank" : KINDS.includes(sp.kind as Kind) ? (sp.kind as Kind) : undefined;
  const lang = LANGS.includes(sp.lang as Lang) ? (sp.lang as Lang) : undefined;
  return <Wizard initialStyle={style} initialKind={kind} initialLang={lang} />;
}
