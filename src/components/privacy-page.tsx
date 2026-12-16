import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { configured } from "@/lib/account/session.server";
import { LangProvider } from "@/lib/locale";
import type { Lang } from "@/lib/model";
import { homePath, privacyPath } from "@/lib/paths";
import { CONTACT, PRIVACY, RESPONSIBLE, UPDATED } from "@/lib/privacy";
import { SITE_NAME } from "@/lib/seo";

const Gap = ({ children }: { children: string }) => <mark className="rounded-sm border border-dashed border-wax bg-transparent px-1.5 font-bold text-wax">[{children}]</mark>;

/** What is kept, where and for how long. Static: whether there are accounts is known when the site is built. */
export function PrivacyPage({ lang }: { lang: Lang }) {
  const t = PRIVACY[lang], w = t.who;
  const h2 = "mb-2 mt-10 font-hand text-2xl font-bold leading-tight";
  return (
    <LangProvider lang={lang}>
      <main lang={lang} className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))]">
        <nav className="font-hand"><Link href={homePath(lang)} className="inline-flex min-h-9 items-center text-muted hover:text-ink">← {SITE_NAME}</Link></nav>
        <article className="max-w-prose text-pretty text-lg leading-relaxed">
          <h1 className="mb-4 mt-8 hyphens-auto break-words font-hand text-4xl font-bold leading-tight sm:text-5xl">{t.title}</h1>
          <p>{t.intro}</p>
          {t.sections.filter((s) => !s.account || configured()).map((s) => (
            <section key={s.h}>
              <h2 className={h2}>{s.h}</h2>
              {s.p.map((p) => <p key={p} className="mb-3">{p}</p>)}
            </section>
          ))}
          <section>
            <h2 className={h2}>{w.h}</h2>
            <p className="mb-3">{w.by} {RESPONSIBLE ?? <Gap>{w.noName}</Gap>}</p>
            <p className="mb-3">{w.write} {CONTACT ? <a className="underline underline-offset-4" href={`mailto:${CONTACT}`}>{CONTACT}</a> : <Gap>{w.noContact}</Gap>}. {w.rights}</p>
          </section>
          <p className="mt-10 text-base text-muted">{t.updated}: <time dateTime={UPDATED}>{new Date(`${UPDATED}T12:00:00Z`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time></p>
        </article>
        <SiteFooter lang={lang} paths={privacyPath} />
      </main>
    </LangProvider>
  );
}
