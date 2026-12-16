import Link from "next/link";
import { LeadExamples } from "@/components/home-examples";
import { KINDS, type Kind, type Lang } from "@/lib/model";
import { GROUPS, OCCASION } from "@/lib/occasions";
import { AROUND } from "@/lib/pages/site";
import { hasPage, indexPath, occasionPath, pagedIn } from "@/lib/paths";
import { fromPreset } from "@/lib/presets";
import { NAME, sampleCard } from "@/lib/samples";
import { SITE_URL } from "@/lib/site";
import { UI_TEXT } from "@/lib/ui";
import { h2 } from "./occasion-landing";
import { PublicPage } from "./public-page";

/** How one of them begins: the example on its page, or the words the app starts with. */
function opening(kind: Kind, lang: Lang) {
  const card = hasPage(kind, lang) ? sampleCard(kind, lang) : fromPreset(kind, OCCASION[kind].styles[0], lang);
  const first = card.blocks.find((b) => b.type === "heading");
  return first?.type === "heading" ? first.text.replaceAll("{name}", NAME[lang]) : "";
}

/** Every occasion in one list, by group: the ones with a page lead to it, the others straight to the app. */
export function OccasionsIndex({ lang }: { lang: Lang }) {
  const ui = UI_TEXT[lang], around = AROUND[lang].index, path = indexPath(lang);
  const jsonLd = [{
    "@context": "https://schema.org", "@type": "CollectionPage", name: around.h1, description: around.intro, inLanguage: lang, url: `${SITE_URL}${path}`,
    mainEntity: { "@type": "ItemList", itemListElement: pagedIn(lang).map((k, i) => ({ "@type": "ListItem", position: i + 1, name: ui.kinds[k], url: `${SITE_URL}${occasionPath(lang, k)}` })) },
  }];
  return (
    <PublicPage lang={lang} here={{ name: ui.site.occasions, path }} h1={around.h1} intro={around.intro} jsonLd={jsonLd} paths={indexPath}>
      <LeadExamples lang={lang} />
      {GROUPS.filter((g) => g !== "leads").map((g) => (
        <section key={g} aria-labelledby={`g-${g}`} className="mt-14">
          <h2 id={`g-${g}`} className={h2}>{ui.begin.groups[g]}</h2>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {KINDS.filter((k) => OCCASION[k].group === g).map((k) => (
              <li key={k}>
                <Link href={hasPage(k, lang) ? occasionPath(lang, k) : `/new?kind=${k}&lang=${lang}`} rel={hasPage(k, lang) ? undefined : "nofollow"}
                  className="group flex min-h-16 items-center gap-4 rounded-lg px-2 py-2 hover:bg-ink/[.04] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
                  <span aria-hidden className="text-3xl">{OCCASION[k].emoji}</span>
                  <span className="min-w-0 hyphens-auto break-words"><span className="block font-hand text-xl leading-tight group-hover:text-wax">{ui.kinds[k]}</span><span className="block text-base leading-snug text-muted">{opening(k, lang)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </PublicPage>
  );
}
