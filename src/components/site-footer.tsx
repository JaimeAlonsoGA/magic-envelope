import { ChevronDown, Coffee, Languages } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { LANGS, type Lang } from "@/lib/model";
import { PAGED, faqPath, homePath, occasionPath } from "@/lib/paths";
import { UI_TEXT } from "@/lib/ui";
import { LangLink } from "./lang-link";

export const COFFEE_URL = "https://buymeacoffee.com/jaimehuman";

/**
 * Site footer, in the page's language: questions, agent access, a coffee and, folded away,
 * every occasion's page and this same page in the other languages (each visitor needs at most one).
 */
export function SiteFooter({ lang = "en", paths = homePath }: { lang?: Lang; paths?: (l: Lang) => string }) {
  const ui = UI_TEXT[lang];
  const link = "inline-flex min-h-9 items-center gap-1.5 text-muted transition-colors hover:text-ink";
  const fold = `${link} cursor-pointer marker:content-none [&::-webkit-details-marker]:hidden`;
  return (
    <footer className="mt-20 w-full border-t border-dashed border-ink/15 pt-6 font-hand">
      <div className="flex flex-wrap items-start justify-center gap-x-6 pb-4">
        <details>
          <summary className={fold}>{ui.site.occasions} <ChevronDown size={16} aria-hidden className="transition-transform [[open]>summary>&]:rotate-180" /></summary>
          <ul className="pb-2">
            {PAGED.map((k) => <li key={k}><Link className={link} href={occasionPath(lang, k)}>{ui.kinds[k]}</Link></li>)}
          </ul>
        </details>
        <Link className={link} href={faqPath(lang)}>{ui.site.faq}</Link>
        <Link className={link} href="/developers">{ui.site.apiDocs}</Link>
        <a className={link} href={COFFEE_URL} target="_blank" rel="noopener noreferrer"><Coffee size={16} aria-hidden /> {ui.site.coffee}</a>
        <details>
          <summary className={fold}><Languages size={16} aria-hidden /><span className="sr-only">{ui.site.languages}: </span>{t(lang).langName} <ChevronDown size={16} aria-hidden className="transition-transform [[open]>summary>&]:rotate-180" /></summary>
          <ul className="pb-2">
            {LANGS.filter((l) => l !== lang).map((l) => <li key={l}><LangLink lang={l} href={paths(l)} className={link}>{t(l).langName}</LangLink></li>)}
          </ul>
        </details>
        <a className={link} href="https://jaimealonso.dev" target="_blank" rel="noopener">{ui.site.madeBy} Jaime Alonso</a>
      </div>
    </footer>
  );
}
