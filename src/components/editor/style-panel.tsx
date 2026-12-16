"use client";

import { Check, ChevronDown, RotateCcw } from "lucide-react";
import { cardStyle } from "@/lib/envelope";
import { FLAGS, t } from "@/lib/i18n";
import { useLang, useUI } from "@/lib/locale";
import { ENVELOPE_PAPERS } from "@/lib/mail";
import { LANGS, type Card } from "@/lib/model";
import { FONTS, FONT_IDS, STYLES, STYLE_IDS, resolveStyle, styleName, type Custom, type FontId } from "@/lib/styles";
import { StyleSwatch } from "../style-swatch";
import { Choice } from "./field";


const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-2.5">
    <h2 className="text-sm text-muted">{title}</h2>
    {children}
  </section>
);

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 hover:bg-ink/5">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="h-9 w-9 cursor-pointer appearance-none rounded-full border border-ink/15 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0" />
      <span className="text-base">{label}</span>
    </label>
  );
}

function FontPicker({ label, value, onChange }: { label: string; value: FontId; onChange: (f: FontId) => void }) {
  return (
    <div className="space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {FONT_IDS.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={value === f} aria-label={FONTS[f].label} title={FONTS[f].label} onClick={() => onChange(f)}
            className={`rounded-md border min-h-10 min-w-11 px-2 text-lg leading-none transition-colors ${value === f ? "border-violet bg-violet-soft/40" : "border-ink/15 hover:bg-ink/5"}`}
            style={{ fontFamily: FONTS[f].css, fontSize: `calc(1.1rem * ${FONTS[f].body})` }}>
            Aa
          </button>
        ))}
      </div>
    </div>
  );
}

/** How it looks. Choosing a style comes first and is usually all; border, colours and fonts wait under "More". */
export function StylePanel({ card, setCard, envelope }: { card: Card; setCard: (p: Partial<Card>) => void; envelope: boolean }) {
  const ui = useUI();
  const appLang = useLang();
  const s = cardStyle(card);
  const custom = card.custom ?? {};
  const setCustom = (patch: Custom) => {
    const next = { ...custom, ...patch };
    (Object.keys(next) as (keyof Custom)[]).forEach((k) => next[k] === undefined && delete next[k]);
    setCard({ custom: Object.keys(next).length ? next : undefined });
  };

  return (
    <div className="space-y-6">
        {/* each one is drawn as it looks, so its name waits in the tooltip */}
        <div role="group" aria-label={ui.theme} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,4.25rem),1fr))] gap-2.5">
          {STYLE_IDS.map((id) => {
            const on = card.style === id;
            return (
              <button key={id} type="button" aria-pressed={on} aria-label={styleName(id, appLang)} title={styleName(id, appLang)} onClick={() => setCard({ style: id, custom: undefined })}
                className="group relative rounded-[6px] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
                <span className={`block rounded-[6px] outline-2 outline-offset-2 transition ${on ? "outline outline-violet" : "outline-transparent group-hover:outline-ink/20 group-hover:outline"}`}>
                  <StyleSwatch s={resolveStyle(id)} className="aspect-[4/3] text-base" />
                </span>
                {on && <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-violet text-on-violet"><Check size={13} aria-hidden /></span>}
              </button>
            );
          })}
        </div>

      {/* on the envelope, its paper: from a curated set, so it always looks right */}
      {envelope && (
        <Section title={ui.envelope}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ui.envelope}>
            <button type="button" role="radio" aria-checked={!custom.envelope} aria-label={ui.styleDefault} title={ui.styleDefault} onClick={() => setCustom({ envelope: undefined })}
              className={`h-11 w-14 rounded-md text-xs ring-offset-2 ring-offset-sheet ${!custom.envelope ? "ring-2 ring-violet" : "ring-1 ring-ink/15"}`}
              style={{ background: STYLES[card.style].envelope }}>
              <span className="rounded bg-white/80 px-1 text-xs text-[#1e1e1e]">{ui.auto}</span>
            </button>
            {ENVELOPE_PAPERS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={custom.envelope === p.color} aria-label={ui.names.papers[p.id]} title={ui.names.papers[p.id]}
                onClick={() => setCustom({ envelope: p.color })}
                className={`h-11 w-14 rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/.12)] ring-offset-2 ring-offset-sheet ${custom.envelope === p.color ? "ring-2 ring-violet" : ""}`}
                style={{ background: p.color }} />
            ))}
          </div>
        </Section>
      )}

      <details className="group border-t border-dashed border-ink/15 pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-lg marker:content-none [&::-webkit-details-marker]:hidden">
          <ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180" /> {ui.editor.more}
        </summary>
        <div className="space-y-6 pt-3">
          <Section title={ui.border}>
            <Choice label={ui.border} value={custom.frame ?? "auto"} onChange={(v) => setCustom({ frame: v === "auto" ? undefined : v })}
              options={[["auto", ui.borders.auto], ["none", ui.borders.none], ["rule", ui.borders.rule], ["ornate", ui.borders.ornate]]} />
          </Section>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <ColorField label={ui.accent} value={s.accent} onChange={(accent) => setCustom({ accent })} />
            <ColorField label={ui.paper} value={s.paper} onChange={(paper) => setCustom({ paper })} />
            <ColorField label={ui.ink} value={s.ink} onChange={(ink) => setCustom({ ink })} />
          </div>
          <FontPicker label={ui.fontTitles} value={s.head} onChange={(head) => setCustom({ head })} />
          <FontPicker label={ui.fontText} value={s.body} onChange={(body) => setCustom({ body })} />
          {card.custom && (
            <button type="button" onClick={() => setCard({ custom: undefined })} className="inline-flex min-h-11 items-center gap-2 text-base text-muted hover:text-ink">
              <RotateCcw size={16} aria-hidden /> {ui.editor.reset}
            </button>
          )}
          <label className="block">
            <span className="text-sm text-muted">{ui.begin.languageShort}</span>
            <select className="field block text-lg" aria-label={ui.begin.language} value={card.lang} onChange={(e) => setCard({ lang: e.target.value as Card["lang"] })}>
              {LANGS.map((l) => <option key={l} value={l}>{FLAGS[l]} {t(l).langName}</option>)}
            </select>
          </label>
        </div>
      </details>
    </div>
  );
}
