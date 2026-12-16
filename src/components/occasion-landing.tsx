import { Plus } from "lucide-react";
import Link from "next/link";
import { Examples } from "@/components/examples";
import { Questions } from "@/components/questions";
import { SiteFooter } from "@/components/site-footer";
import { FAQ, brief } from "@/lib/faq";
import { LangProvider } from "@/lib/locale";
import type { Lang } from "@/lib/model";
import { OCCASION } from "@/lib/occasions";
import { homePath, occasionPath, type PagedKind } from "@/lib/paths";
import { samples } from "@/lib/samples";
import { SITE_NAME, occasionCopy } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { styleName, type StyleId } from "@/lib/styles";
import { UI_TEXT } from "@/lib/ui";

/**
 * Landing page per occasion and language. Three example invitations are the page: each is a different, believable
 * celebration, and opens the editor in its style (the link decides language, occasion and style, so there's
 * nothing left to ask). What people still want to know waits in a few questions below.
 */
export function OccasionLanding({ kind, lang }: { kind: PagedKind; lang: Lang }) {
  const o = occasionCopy(lang, kind);
  const { styles } = OCCASION[kind];
  const ui = UI_TEXT[lang];
  const start = (style?: StyleId) => `/new?kind=${kind}&lang=${lang}${style ? `&style=${style}` : ""}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: o.h1,
    description: o.intro,
    inLanguage: lang,
    url: `${SITE_URL}${occasionPath(lang, kind)}`,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    potentialAction: { "@type": "CreateAction", name: ui.landing.go, target: `${SITE_URL}${start(styles[0])}` },
  };

  return (
    <LangProvider lang={lang}>
      <main className="mx-auto flex min-h-dvh max-w-[84rem] flex-col px-5 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))] lg:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <nav className="font-hand"><Link href={homePath(lang)} className="inline-flex min-h-9 items-center text-muted hover:text-ink">← {SITE_NAME}</Link></nav>

        <header className="mx-auto mb-10 mt-4 max-w-3xl text-center">
          <h1 className="hyphens-auto break-words text-balance font-hand text-4xl font-bold leading-tight sm:text-5xl">{o.h1}</h1>
          {/* the button opens this occasion in the editor, in the first style below */}
          <Link href={start(styles[0])}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-wax px-6 py-3 font-hand text-xl text-on-wax shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
            <Plus size={20} aria-hidden /> {ui.landing.go}
          </Link>
        </header>

        <Examples label={ui.site.examples} items={samples(kind, lang).map((card) => ({ card, href: start(card.style), name: styleName(card.style, lang) }))} />
        <p className="mt-4 text-center font-hand">
          <Link href={start()} className="inline-flex min-h-11 items-center text-lg text-muted underline decoration-dotted underline-offset-4 hover:text-ink">{ui.site.moreStyles}</Link>
        </p>

        <Questions className="mx-auto mt-12 w-full max-w-2xl" items={[{ q: FAQ[lang].what, a: o.intro }, ...brief(lang, kind === "letter")]} />

        <SiteFooter lang={lang} paths={(l) => occasionPath(l, kind)} />
      </main>
    </LangProvider>
  );
}
