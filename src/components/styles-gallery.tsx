import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Lang } from "@/lib/model";
import { AROUND } from "@/lib/pages/site";
import { galleryPath, hasPage, occasionPath } from "@/lib/paths";
import { styleSamples } from "@/lib/samples";
import { SITE_URL } from "@/lib/site";
import { styleName } from "@/lib/styles";
import { UI_TEXT } from "@/lib/ui";
import { CardPreview } from "./card/card-preview";
import { PublicPage } from "./public-page";

/** Every style on one page, each on an invitation it suits. The ones out of sight aren't drawn, nor their fonts loaded. */
export function StylesGallery({ lang }: { lang: Lang }) {
  const ui = UI_TEXT[lang], around = AROUND[lang], path = galleryPath(lang);
  const all = styleSamples(lang);
  const jsonLd = [{
    "@context": "https://schema.org", "@type": "CollectionPage", name: around.gallery.h1, description: around.gallery.intro, inLanguage: lang, url: `${SITE_URL}${path}`,
    mainEntity: { "@type": "ItemList", itemListElement: all.map(({ style }, i) => ({ "@type": "ListItem", position: i + 1, name: styleName(style, lang), url: `${SITE_URL}${path}#${style}` })) },
  }];
  return (
    <PublicPage lang={lang} here={{ name: ui.site.styles, path }} h1={around.gallery.h1} intro={around.gallery.intro} jsonLd={jsonLd} paths={galleryPath}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 [--h:15rem] [--z:.36] sm:grid-cols-3 sm:gap-x-6 sm:[--h:21rem] sm:[--z:.5] lg:grid-cols-4">
        {all.map(({ style, card, kinds }) => (
          <li key={style} id={style} className="min-w-0 scroll-mt-6 hyphens-auto break-words [contain-intrinsic-size:auto_calc(var(--h)+6rem)] [content-visibility:auto]">
            <article>
              <div className="group relative pt-1">
                <CardPreview card={card} className="transition-transform duration-200 group-hover:-translate-y-1" />
                <h2 className="mt-3 font-hand text-xl leading-tight">
                  <Link href={`/new?style=${style}&lang=${lang}`} rel="nofollow" title={around.use}
                    className="inline-flex items-center gap-2 rounded-md after:absolute after:inset-0 hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
                    {styleName(style, lang)} <ArrowRight size={16} aria-hidden className="shrink-0" />
                  </Link>
                </h2>
              </div>
              {kinds.length > 0 && (
                <p className="mt-1 text-base leading-snug text-muted">
                  {around.goodFor}: {kinds.map((k, i) => <span key={k}>{i > 0 && ", "}{hasPage(k, lang) ? <Link href={occasionPath(lang, k)} className="underline decoration-dotted underline-offset-4 hover:text-ink">{ui.kinds[k]}</Link> : ui.kinds[k]}</span>)}
                </p>
              )}
            </article>
          </li>
        ))}
      </ul>
    </PublicPage>
  );
}
