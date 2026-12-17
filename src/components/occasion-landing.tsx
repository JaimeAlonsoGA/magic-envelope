import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { Examples } from "@/components/examples";
import { Questions } from "@/components/questions";
import type { Lang } from "@/lib/model";
import { OCCASION } from "@/lib/occasions";
import { fullPage, ownWords } from "@/lib/pages";
import { AROUND } from "@/lib/pages/site";
import { galleryPath, hasPage, indexPath, langsOf, occasionPath, pagedIn, type PagedKind } from "@/lib/paths";
import { sampleCard, samples } from "@/lib/samples";
import { SITE_NAME, occasionCopy } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { resolveStyle, styleName, type StyleId } from "@/lib/styles";
import { UI_TEXT } from "@/lib/ui";
import { CardPreview } from "./card/card-preview";
import { PublicPage } from "./public-page";
import { StyleSwatch } from "./style-swatch";
import { Wordings } from "./wordings";

/** Where a lead goes next. The others point at their own group. */
const NEXT: Partial<Record<PagedKind, PagedKind[]>> = {
  event: ["meetup", "workshop", "webinar", "hackathon"], launch: ["opening", "booklaunch", "demoday", "savethedate"],
  letter: ["loveletter", "thanks", "futureself", "ask"], party: ["birthday", "housewarming", "halloween", "christmas"],
};
const related = (kind: PagedKind, lang: Lang) =>
  (NEXT[kind] ?? pagedIn(lang).filter((k) => k !== kind && OCCASION[k].group === OCCASION[kind].group)).filter((k) => hasPage(k, lang)).slice(0, 6);

export const h2 = "mb-5 font-hand text-2xl leading-tight sm:text-3xl";
const chip = "inline-flex min-h-11 max-w-full py-1.5 text-left leading-tight items-center gap-2 rounded-full border border-dashed border-ink/25 bg-sheet/60 px-4 font-hand text-lg hover:border-solid hover:border-ink/50 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/**
 * Landing page per occasion and language: its own example, its own words to copy, the styles that suit it and the
 * questions people ask about that and nothing else. Every link opens the editor with the choice already made.
 */
export function OccasionLanding({ kind, lang }: { kind: PagedKind; lang: Lang }) {
  const o = occasionCopy(lang, kind), own = ownWords(lang, kind), around = AROUND[lang];
  const { styles } = OCCASION[kind];
  const ui = UI_TEXT[lang];
  const go = kind === "letter" || OCCASION[kind].group === "letters" ? around.write : ui.landing.go;
  const path = occasionPath(lang, kind);
  const start = (style?: StyleId) => `/new?kind=${kind}&lang=${lang}${style ? `&style=${style}` : ""}`;
  const items = own.qa.map(([q, a]) => ({ q, a }));
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "WebPage", name: o.h1, description: o.intro, inLanguage: lang, url: `${SITE_URL}${path}`,
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      potentialAction: { "@type": "CreateAction", name: go, target: `${SITE_URL}${start(styles[0])}` },
    },
    { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang, mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const named = own.words.some((w) => w.includes("{name}"));
  const wordings = (className: string) => (
    <section aria-labelledby="words" className="w-full">
      <h2 id="words" className={h2}>{around.words}</h2>
      <Wordings items={own.words} className={className} />
      {named && <p className="mt-3 text-base text-muted">{around.name}</p>}
    </section>
  );

  return (
    <PublicPage lang={lang} up={[{ name: ui.site.occasions, path: indexPath(lang) }]} here={{ name: o.h1, path }} h1={o.h1} intro={o.intro} jsonLd={jsonLd}
      paths={(l) => occasionPath(l, kind)} langs={langsOf(kind)}
      action={
        <Link href={start(styles[0])}
          className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-wax px-6 py-3 font-hand text-xl text-on-wax shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
          <Plus size={20} aria-hidden /> {go}
        </Link>
      }>
      {fullPage(lang, kind) ? (
        <div className="mx-auto grid w-full max-w-5xl items-start gap-10 lg:grid-cols-[23rem_minmax(0,1fr)] lg:gap-14">
          <section aria-label={ui.site.examples} className="mx-auto w-full max-w-[23rem] [--h:30rem] [--z:.64]">
            <article className="group relative">
              <CardPreview card={sampleCard(kind, lang)} className="transition-transform duration-200 group-hover:-translate-y-1" />
              <Link href={start(styles[0])} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-md font-hand text-lg text-muted transition-colors after:absolute after:inset-0 hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
                {styleName(styles[0], lang)} <ArrowRight size={16} aria-hidden />
              </Link>
            </article>
          </section>
          {wordings("")}
        </div>
      ) : (
        <>
          <Examples label={ui.site.examples} items={samples(kind, lang).map((card) => ({ card, href: start(card.style), name: styleName(card.style, lang) }))} />
          <div className="mt-14">{wordings("sm:grid-cols-3")}</div>
        </>
      )}

      <section aria-labelledby="suits" className="mx-auto mt-14 w-full max-w-5xl">
        <h2 id="suits" className={h2}>{around.suits}</h2>
        <ul className="grid grid-cols-3 gap-3 [&>li]:min-w-0 sm:grid-cols-6 sm:gap-4">
          {styles.map((id) => (
            <li key={id}>
              <Link href={start(id)} className="group block rounded-md hyphens-auto break-words text-center font-hand text-base text-muted hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
                <StyleSwatch s={resolveStyle(id)} className="mb-2 aspect-[4/5] w-full text-2xl transition-transform duration-200 group-hover:-translate-y-1" />
                {styleName(id, lang)}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center font-hand">
          <Link href={galleryPath(lang)} className="inline-flex min-h-11 items-center text-lg text-muted underline decoration-dotted underline-offset-4 hover:text-ink">{ui.site.moreStyles}</Link>
        </p>
      </section>

      <Questions className="mx-auto mt-12 w-full max-w-2xl" items={items} />

      <section aria-labelledby="related" className="mx-auto mt-14 w-full max-w-3xl text-center">
        <h2 id="related" className={h2}>{around.related}</h2>
        <ul className="flex flex-wrap justify-center gap-2">
          {related(kind, lang).map((k) => <li key={k} className="max-w-full"><Link href={occasionPath(lang, k)} className={chip}><span aria-hidden>{OCCASION[k].emoji}</span> <span className="min-w-0 hyphens-auto break-words">{ui.kinds[k]}</span></Link></li>)}
          <li><Link href={indexPath(lang)} className={chip}>{around.all} <ArrowRight size={16} aria-hidden /></Link></li>
        </ul>
      </section>
    </PublicPage>
  );
}
