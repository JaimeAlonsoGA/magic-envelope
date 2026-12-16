"use client";

import { ArrowLeft, Check, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_EMOJI, blankCard, fromPreset, toFill } from "@/lib/blocks";
import { createDraft, getLastLang, setLastLang } from "@/lib/drafts";
import { useHydrated, usePageMeta } from "@/lib/hooks";
import { t as letterText } from "@/lib/i18n";
import { useLang, useUI } from "@/lib/locale";
import { LANGS, type Card, type Kind, type Lang } from "@/lib/model";
import { homePath, occasionCopy } from "@/lib/seo";
import { STYLES, STYLE_GROUPS, STYLE_IDS, resolveStyle, styleName, type StyleId } from "@/lib/styles";
import { CardView } from "./card/card-view";
import { OccasionTiles } from "./occasion-tiles";
import { SketchButton, SketchLink } from "./sketch";
import { StyleSwatch } from "./style-swatch";

export type Start = Kind | "blank";
type Props = { initialStyle?: StyleId; initialKind?: Start; initialLang?: Lang };

const cardFor = (kind: Start, style: StyleId, lang: Lang): Card => (kind === "blank" ? blankCard(style, lang) : fromPreset(kind, style, lang));

/**
 * Starting without AI: the occasion, then the style. Each choice is in the address (/new?kind=…&style=…&lang=…),
 * so Back works everywhere and a link can decide as much as it wants; one that decides both has nothing to ask.
 */
export function Wizard({ initialStyle, initialKind, initialLang }: Props) {
  // the language comes from this device, so the steps render on the client; until then, their outline
  const hydrated = useHydrated();
  if (!hydrated) return <Outline />;
  if (initialStyle && initialKind) return <Outline><StartNow kind={initialKind} style={initialStyle} lang={initialLang ?? getLastLang()} /></Outline>;
  return <Steps key={initialKind ?? "-"} initialStyle={initialStyle} initialKind={initialKind} initialLang={initialLang} />;
}

/** Creates the draft once (Strict Mode runs effects twice) and replaces /new, so Back returns to the page the link was on. */
function StartNow({ kind, style, lang }: { kind: Start; style: StyleId; lang: Lang }) {
  const router = useRouter();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    setLastLang(lang);
    router.replace(`/edit/${createDraft(toFill(cardFor(kind, style, lang)))}`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** The page's shape before hydration: no blank flash, no layout jump. */
function Outline({ children }: { children?: React.ReactNode }) {
  return (
    <main aria-busy className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4 pb-10 pt-[max(.5rem,env(safe-area-inset-top))]">
      <div className="h-14" />
      <div className="mx-auto mb-7 mt-6 h-9 w-64 max-w-full rounded-full bg-ink/5" />
      <div className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => <div key={i} className="h-16 rounded-xl bg-ink/5" />)}
      </div>
      {children}
    </main>
  );
}

function Steps({ initialStyle, initialKind: kind, initialLang }: Props) {
  const ui = useUI();
  const appLang = useLang();
  const [lang, setLang] = useState<Lang>(() => initialLang ?? getLastLang());
  const title = kind ? ui.begin.style : ui.begin.occasion;
  usePageMeta(appLang, title);
  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col px-4 pb-10 pt-[max(.5rem,env(safe-area-inset-top))] font-hand">
      <header className="flex h-14 items-center justify-between gap-3">
        <SketchLink href={kind ? `/new?lang=${lang}` : homePath(appLang)} size="icon" seed="back" aria-label={kind ? ui.back : ui.home}><ArrowLeft size={20} aria-hidden /></SketchLink>
        {/* detected, never asked: changing it is a small thing in the corner */}
        <label className="flex min-h-11 items-center gap-2 text-base text-muted">
          <Languages size={18} aria-hidden /><span className="sr-only">{ui.begin.language}</span>
          <select value={lang} title={ui.begin.language} onChange={(e) => setLang(e.target.value as Lang)} className="min-h-11 cursor-pointer rounded-md bg-transparent pr-1 text-ink">
            {LANGS.map((l) => <option key={l} value={l} className="bg-sheet text-ink">{letterText(l).langName}</option>)}
          </select>
        </label>
      </header>
      <h1 className="mb-7 mt-6 text-center text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
      {kind ? <PickStyle kind={kind} lang={lang} /> : (
        <div className="mx-auto w-full max-w-2xl"><OccasionTiles href={(k) => `/new?kind=${k}&lang=${lang}${initialStyle ? `&style=${initialStyle}` : ""}`} /></div>
      )}
    </main>
  );
}

/** One style is already chosen, so this step can be a single tap. */
function PickStyle({ kind, lang }: { kind: Start; lang: Lang }) {
  const ui = useUI();
  const appLang = useLang();
  const router = useRouter();
  const suggested = kind === "blank" ? (["parchment", "minimal", "notebook"] as StyleId[]) : occasionCopy(lang, kind).styles;
  const [style, setStyle] = useState<StyleId>(suggested[0]);
  const card = useMemo(() => cardFor(kind, style, lang), [kind, style, lang]);
  const start = () => {
    setLastLang(lang);
    router.push(`/edit/${createDraft(toFill(card))}`);
  };
  const option = (id: StyleId) => (
    <button key={id} type="button" aria-pressed={style === id} onClick={() => setStyle(id)} className="group min-w-0 rounded-md text-left focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
      <span className={`block rounded-[6px] outline-2 outline-offset-2 ${style === id ? "outline outline-violet" : "outline-transparent group-hover:outline group-hover:outline-ink/25"}`}>
        <StyleSwatch s={resolveStyle(id)} className="aspect-[4/3] text-base" />
      </span>
      <span className="mt-1.5 flex items-center gap-1 text-base leading-tight">{style === id && <Check size={15} className="shrink-0 text-violet" aria-hidden />}{styleName(id, appLang)}</span>
    </button>
  );
  return (
    <div className="grid grid-cols-1 gap-8 pb-24 sm:grid-cols-[minmax(0,1fr)_18rem] sm:items-start">
      <div className="sm:order-last sm:sticky sm:top-4">
        {/* the real invitation, small */}
        <div role="img" aria-label={`${ui.begin.preview}: ${kind === "blank" ? ui.begin.blank : ui.kinds[kind]}, ${styleName(style, appLang)}`}
          className="mx-auto h-60 w-[17.5rem] max-w-full overflow-hidden [mask-image:linear-gradient(to_bottom,#000_82%,transparent)] sm:h-[26rem]">
          <div inert className="pointer-events-none w-[35rem] p-3 [zoom:0.5]"><CardView card={card} shareUrl="https://magic-envelope.com" ghosts /></div>
        </div>
        <p className="mt-2 text-center text-muted" aria-hidden>{kind === "blank" ? ui.begin.blank : <>{KIND_EMOJI[kind]} {ui.kinds[kind]}</>}</p>
      </div>
      <div className="space-y-7">
        <section>
          <h2 className="mb-2.5 text-lg text-muted">{ui.begin.suggested}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.25rem),1fr))] gap-3 sm:grid-cols-3 sm:gap-4">{suggested.map(option)}</div>
        </section>
        {STYLE_GROUPS.map((g) => {
          const ids = STYLE_IDS.filter((id) => STYLES[id].group === g && !suggested.includes(id));
          return ids.length > 0 && (
            <section key={g}>
              <h2 className="mb-2.5 text-lg text-muted">{ui.groups[g]}</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.25rem),1fr))] gap-3 sm:grid-cols-3 sm:gap-4">{ids.map(option)}</div>
            </section>
          );
        })}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center bg-gradient-to-t from-bg from-60% to-transparent px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-8">
        <SketchButton tone="wax" size="lg" seed="create" className="w-full max-w-md !bg-bg" onClick={start}>{ui.landing.go}</SketchButton>
      </div>
    </div>
  );
}
