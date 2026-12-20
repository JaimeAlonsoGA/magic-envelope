"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState } from "react";
import { cardStyle } from "@/lib/envelope";
import { FLAGS, t } from "@/lib/i18n";
import { useUI } from "@/lib/locale";
import { ENVELOPE_PAPERS } from "@/lib/mail";
import { LANGS, type Card } from "@/lib/model";
import { OCCASION } from "@/lib/occasions";
import { FONTS, FONT_IDS, HAND_FONTS, STYLES, type Custom, type FontId } from "@/lib/styles";
import { Expand, MoreButton } from "../expand";
import { StylePicker } from "../style-picker";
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

/** A few faces that differ most, the one in use, and the rest behind More. */
const FONTS_FIRST: FontId[] = ["playfair", "inter", "kalam", "courier", "cinzel", "fredoka", "jost", "caveat"];
function FontPicker({ label, value, onChange }: { label: string; value: FontId; onChange: (f: FontId) => void }) {
  const [open, setOpen] = useState(false);
  const [first] = useState(() => (FONTS_FIRST.includes(value) ? FONTS_FIRST : [value, ...FONTS_FIRST]));
  const id = useId();
  const face = (f: FontId) => (
    <button key={f} type="button" role="radio" aria-checked={value === f} aria-label={FONTS[f].label} title={FONTS[f].label} onClick={() => onChange(f)}
      className={`rounded-md border min-h-10 min-w-11 px-2 text-lg leading-none transition-colors ${value === f ? "border-violet bg-violet-soft/40" : "border-ink/15 hover:bg-ink/5"}`}
      style={{ fontFamily: FONTS[f].css, fontSize: `calc(1.1rem * ${FONTS[f].body})` }}>
      Aa
    </button>
  );
  return (
    <div className="space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      <div role="radiogroup" aria-label={label}>
        <div className="flex flex-wrap gap-1.5">{first.map(face)}</div>
        <MoreButton open={open} onClick={() => setOpen(!open)} controls={id} className="text-base text-muted" />
        <div id={id} className={open ? "flex flex-wrap gap-1.5" : "hidden"}>{FONT_IDS.filter((f) => !first.includes(f) && !HAND_FONTS.includes(f)).map(face)}</div>
      </div>
    </div>
  );
}

/** How it looks. Choosing a style comes first and is usually all; border, colours and fonts wait under "More". */
export function StylePanel({ card, setCard, envelope }: { card: Card; setCard: (p: Partial<Card>) => void; envelope: boolean }) {
  const ui = useUI();
  const s = cardStyle(card);
  const custom = card.custom ?? {};
  const setCustom = (patch: Custom) => {
    const next = { ...custom, ...patch };
    (Object.keys(next) as (keyof Custom)[]).forEach((k) => next[k] === undefined && delete next[k]);
    setCard({ custom: Object.keys(next).length ? next : undefined });
  };

  return (
    <div className="space-y-6">
      <StylePicker suggested={OCCASION[card.kind].styles} value={card.style} onPick={(id) => setCard({ style: id, custom: undefined })}
        grid="grid grid-cols-2 gap-2.5 @[15rem]:grid-cols-3" />

      {/* on the envelope, its paper: from a curated set, so it always looks right */}
      {envelope && (
        <Section title={ui.envelope}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2 @[19rem]:grid-cols-7" role="radiogroup" aria-label={ui.envelope}>
            <button type="button" role="radio" aria-checked={!custom.envelope} aria-label={ui.styleDefault} title={ui.styleDefault} onClick={() => setCustom({ envelope: undefined })}
              className={`col-span-2 h-11 rounded-md text-xs ring-offset-2 ring-offset-sheet ${!custom.envelope ? "ring-2 ring-violet" : "ring-1 ring-ink/15"}`}
              style={{ background: STYLES[card.style].envelope }}>
              <span className="rounded bg-white/80 px-1 text-xs text-[#1e1e1e]">{ui.auto}</span>
            </button>
            {ENVELOPE_PAPERS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={custom.envelope === p.color} aria-label={ui.names.papers[p.id]} title={ui.names.papers[p.id]}
                onClick={() => setCustom({ envelope: p.color })}
                className={`h-11 rounded-md shadow-[inset_0_0_0_1px_rgb(0_0_0/.12)] ring-offset-2 ring-offset-sheet ${custom.envelope === p.color ? "ring-2 ring-violet" : ""}`}
                style={{ background: p.color }} />
            ))}
          </div>
        </Section>
      )}

      <Expand className="border-t border-dashed border-ink/15 pt-2" buttonClass="w-full" bodyClass="space-y-6 pt-3">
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
      </Expand>
    </div>
  );
}
