import Link from "next/link";
import { Questions } from "@/components/questions";
import { SiteFooter } from "@/components/site-footer";
import { FAQ, faqItems, faqJsonLd } from "@/lib/faq";
import { LangProvider } from "@/lib/locale";
import type { Lang } from "@/lib/model";
import { faqPath, homePath } from "@/lib/paths";
import { SITE_NAME } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

/** The public answers, in the page's language. The JSON-LD matches the questions on the page. */
export function FaqPage({ lang }: { lang: Lang }) {
  const jsonLd = JSON.stringify(faqJsonLd(lang, `${SITE_URL}${faqPath(lang)}`)).replace(/</g, "\\u003c");
  return (
    <LangProvider lang={lang}>
      <main lang={lang} className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <nav className="font-hand"><Link href={homePath(lang)} className="text-muted hover:text-ink">← {SITE_NAME}</Link></nav>
        <h1 className="hyphens-auto break-words mb-8 mt-8 text-balance font-hand text-4xl font-bold leading-tight sm:text-5xl">{FAQ[lang].title}</h1>
        <Questions items={faqItems(lang)} />
        <SiteFooter lang={lang} paths={faqPath} />
      </main>
    </LangProvider>
  );
}
