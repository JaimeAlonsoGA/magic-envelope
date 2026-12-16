import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { LangProvider } from "@/lib/locale";
import { LANGS, type Lang } from "@/lib/model";
import { homePath } from "@/lib/paths";
import { SITE_NAME } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { JsonLd } from "./json-ld";

type Step = { name: string; path: string };

/** A page to read: where it sits (and the same, for search engines), its title, one paragraph, and the rest. */
export function PublicPage({ lang, up, here, h1, intro, action, jsonLd, paths, langs = LANGS, children }: {
  lang: Lang;
  /** The pages above this one, besides the home page. */
  up?: Step[]; here: Step;
  h1: string; intro: string; action?: ReactNode; jsonLd: object[];
  paths: (l: Lang) => string; langs?: readonly Lang[]; children: ReactNode;
}) {
  const above: Step[] = [{ name: SITE_NAME, path: homePath(lang) }, ...(up ?? [])];
  return (
    <LangProvider lang={lang}>
      <main className="mx-auto flex min-h-dvh max-w-[84rem] flex-col px-5 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))] lg:px-8">
        {jsonLd.map((data, i) => <JsonLd key={i} data={data} />)}
        <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [...above, here].map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, item: `${SITE_URL}${s.path}` })) }} />
        <nav className="flex flex-wrap items-center gap-x-2 font-hand">
          {above.map((s, i) => <span key={s.path} className="inline-flex items-center gap-2 text-muted">{i === 0 ? "←" : <span aria-hidden>/</span>} <Link href={s.path} className="inline-flex min-h-9 items-center hover:text-ink">{s.name}</Link></span>)}
        </nav>
        <header className="mx-auto mb-10 w-full mt-4 max-w-3xl text-center">
          <h1 className="hyphens-auto break-words text-balance font-hand text-4xl font-bold leading-tight sm:text-5xl">{h1}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted">{intro}</p>
          {action}
        </header>
        {children}
        <SiteFooter lang={lang} paths={paths} langs={langs} />
      </main>
    </LangProvider>
  );
}
