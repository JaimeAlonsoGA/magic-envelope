"use client";

import { NewLetters } from "./reply/new-letters";
import { CalendarDays, CircleUserRound, CopyPlus, Link2, Mail, Send, Star, Trash2, Users, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { endReturn, loose, useAccount } from "@/lib/account/client";
import { eventDate, listTitle } from "@/lib/blocks";
import { deleteDraft, duplicateDraft, useDrafts } from "@/lib/drafts";
import { useFlash } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Draft } from "@/lib/model";
import { haptic } from "@/lib/native";
import { usePeople } from "@/lib/people";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { AccountDialog, type Step } from "./account/account-dialog";
import { Assistant } from "./assistant";
import { CardPreview } from "./card/card-preview";
import { PeopleDialog } from "./invite/people-dialog";
import { OccasionTiles } from "./occasion-tiles";
import { SiteFooter } from "./site-footer";
import { RoughUnderline } from "./sketch";

const focusRing = "rounded-md focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-8 focus-visible:outline-violet";

/** "17 Oct" this year, "17 Oct 2027" otherwise. */
const shortDate = (d: Date, lang: string) =>
  d.toLocaleDateString(lang, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });

/** "2 hours ago", in the reader's language. */
function relative(at: number, now: number, lang: string) {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const s = (at - now) / 1000;
  for (const [unit, size] of [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]] as const)
    if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit);
  return rtf.format(0, "minute");
}

/** An invitation in the list: the top of it, its title and where it stands, in line with its neighbours. */
function DraftTile({ dr }: { dr: Draft }) {
  const ui = useUI();
  const router = useRouter();
  const lang = useLang();
  const [armed, arm] = useFlash(2500);
  const [now] = useState(() => Date.now());
  const when = eventDate(dr.card);
  const guests = dr.guests?.filter((g) => g.name.trim()).length ?? 0;
  const del = () => {
    if (!armed) { arm(); haptic("warn"); return; }
    deleteDraft(dr.id);
  };
  return (
    <li className="group/tile relative row-span-3 grid grid-rows-subgrid content-start gap-y-1.5">
      <Link href={`/edit/${dr.id}`} tabIndex={-1} aria-hidden className={`group block ${focusRing}`}>
        <CardPreview card={dr.card} className="transition-transform duration-200 group-hover:-translate-y-1" />
      </Link>
      {/* a letter written back that wasn't opened yet: straight to it */}
      <div className="absolute left-1.5 top-1.5 empty:hidden"><NewLetters draft={dr} small /></div>
      {/* actions sit on the preview's lower corner: clear of its title, and the words below get the full width */}
      <div className="absolute right-1.5 top-[calc(var(--h)-.375rem)] flex -translate-y-full gap-0.5 rounded-lg bg-bg/85 p-0.5 shadow-sm backdrop-blur transition-opacity sm:opacity-0 sm:group-focus-within/tile:opacity-100 sm:group-hover/tile:opacity-100">
        <Link href={`/edit/${dr.id}/invite`} aria-label={`${ui.editor.invite} · ${listTitle(dr.card)}`} title={ui.editor.invite}
          className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink">
          <Send size={15} />
        </Link>
        <button type="button" aria-label={ui.duplicate} title={ui.duplicate}
          onClick={() => { const id = duplicateDraft(dr.id); if (id) router.push(`/edit/${id}`); }}
          className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink">
          <CopyPlus size={15} />
        </button>
        <button type="button" aria-label={armed ? (dr.publishedId ? ui.confirmUnpublish : ui.confirmDelete) : ui.delete} title={armed ? (dr.publishedId ? ui.confirmUnpublish : ui.confirmDelete) : ui.delete} onClick={del}
          className={`grid h-9 w-9 place-items-center rounded-md transition-colors ${armed ? "bg-wax text-on-wax" : "text-muted hover:bg-ink/5 hover:text-wax"}`}>
          <Trash2 size={15} />
        </button>
      </div>
      <Link href={`/edit/${dr.id}`} className="row-span-2 grid grid-rows-subgrid hover:text-wax">
        <span className="line-clamp-2 text-lg leading-tight">{listTitle(dr.card)}</span>
        {/* when it is, who it's for, whether it's out */}
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 self-start text-sm text-muted">
          {when
            ? <span className="inline-flex items-center gap-1 whitespace-nowrap"><CalendarDays size={13} />{shortDate(when, lang)}</span>
            : <span>{ui.tile.edited(relative(dr.updatedAt, now, lang))}</span>}
          {!!guests && <span className="inline-flex items-center gap-1"><Users size={13} />{guests}</span>}
          {dr.copy && <span>{ACCOUNT_TEXT[lang].copy}</span>}
          {dr.publishedId && <span className="inline-flex items-center gap-1 text-violet"><Link2 size={13} />{ui.tile.published}</span>}
        </span>
      </Link>
    </li>
  );
}

/** One thing to do here: say what you're celebrating. Everything else is further down, or quieter. */
export function Home({ rating, children }: { rating?: { count: number; average: number }; children?: ReactNode }) {
  const ui = useUI();
  const lang = useLang();
  const drafts = useDrafts();
  const { on, me, back } = useAccount();
  const a = ACCOUNT_TEXT[lang];
  const [asked, setAccount] = useState<Step | null>(null);
  const account = asked ?? (back ? "account" : null); // back from Google: as it was
  const onlyHere = me && !me.out ? loose().length : 0;
  const people = usePeople();
  const [managing, setManaging] = useState(false);
  const peopleButton = useRef<HTMLButtonElement>(null);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[84rem] flex-col items-center px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(.5rem,env(safe-area-inset-top))] font-hand lg:px-8">
      {/* whoever comes back for an invitation finds the way to it before anything else */}
      <div className="flex min-h-11 w-full items-center gap-x-2">
        {(on || me) && (
          <button type="button" onClick={() => setAccount("account")} className={`inline-flex min-h-11 min-w-0 max-w-full items-center gap-2 px-2 text-left text-base leading-tight text-muted hover:text-ink ${focusRing}`}>
            <CircleUserRound size={18} className="shrink-0" aria-hidden /> <span className={me && !me.out ? "min-w-0 truncate" : "min-w-0 text-balance"}>{!me ? a.entry : me.out ? a.out : me.email}</span>
          </button>
        )}
        {drafts.length > 0 && (
          <a href="#yours" className={`ml-auto shrink-0 inline-flex min-h-11 items-center gap-2 px-2 text-lg text-muted hover:text-ink ${focusRing}`}>
            <Mail size={18} aria-hidden /> {ui.landing.yours} <span className="tabular-nums">({drafts.length})</span>
          </a>
        )}
      </div>

      {/* wordmark in the app's own hand: Kalam + a hand-drawn wax-red stroke (letters keep their own styles) */}
      <p className="text-center text-2xl font-bold leading-none tracking-tight sm:text-3xl">
        Magic <span className="relative inline-block">Envelope<RoughUnderline seed="wordmark" stroke="var(--wax)" /></span>
      </p>
      <h1 className="hyphens-auto break-words mt-7 text-balance text-center text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{ui.site.tagline}</h1>
      <p className="mt-2 text-center text-lg leading-snug text-muted">{ui.site.noAds}</p>
      {rating && rating.count >= 3 && (
        <p className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-muted">
          <Star size={14} className="text-[#d29a12]" fill="currentColor" aria-hidden />
          <span className="text-ink">{rating.average.toFixed(1)}</span>
          <span>· {ui.site.ratings(rating.count)}</span>
        </p>
      )}

      <div className="mt-6 flex w-full justify-center sm:mt-8">
        {/* on once the model provider is set up; without it, the occasions are the way in */}
        {process.env.NEXT_PUBLIC_ASSISTANT === "on" ? <Assistant /> : (
          <section aria-labelledby="occasions" className="w-full max-w-2xl">
            <h2 id="occasions" className="mb-5 text-center text-2xl leading-tight sm:text-3xl">{ui.begin.occasion}</h2>
            <OccasionTiles href={(k) => `/new?kind=${k}&lang=${lang}`} />
          </section>
        )}
      </div>

      {drafts.length > 0 && (
        <section id="yours" className="mt-14 w-full scroll-mt-4">
          <div className="mb-5 flex flex-wrap items-center gap-x-4">
            <h2 className="mr-auto text-2xl">{ui.landing.yours}</h2>
            {/* everyone from these letters, to tidy up without opening one */}
            {people.length > 0 && (
              <button ref={peopleButton} type="button" onClick={() => setManaging(true)} className={`inline-flex min-h-11 items-center gap-2 px-2 text-lg text-muted hover:text-ink ${focusRing}`}>
                <UsersRound size={18} aria-hidden /> {INVITE_TEXT[lang].yours} <span className="tabular-nums">({people.length})</span>
              </button>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 [--h:13rem] [--z:.34] sm:grid-cols-3 sm:gap-x-6 sm:[--h:19rem] sm:[--z:.5] lg:grid-cols-4">
            {drafts.map((dr) => <DraftTile key={dr.id} dr={dr} />)}
          </ul>
          {onlyHere > 0 && (
            <p className="mt-6 flex flex-wrap items-center gap-x-3 text-base text-muted">{a.onlyHere(onlyHere)}
              <button type="button" className={`min-h-11 text-violet underline-offset-4 hover:underline ${focusRing}`} onClick={() => setAccount("also")}>{a.saveThese(onlyHere)}</button>
            </p>
          )}
        </section>
      )}
      {managing && <PeopleDialog from={peopleButton} onClose={() => setManaging(false)} />}
      {account && <AccountDialog start={account} onClose={() => { setAccount(null); endReturn(); }} />}

      {children}

      <div className="mt-auto w-full"><SiteFooter lang={lang} /></div>
    </main>
  );
}
