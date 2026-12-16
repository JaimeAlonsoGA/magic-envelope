"use client";

import { PencilLine, Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { cardTitle, isEmpty } from "@/lib/blocks";
import { cardStyle } from "@/lib/envelope";
import { useUI } from "@/lib/locale";
import type { Card } from "@/lib/model";
import type { Focus, Suggestion } from "@/lib/suggest";
import { RADIUS, styleVars, type Frame, type Resolved, type Texture } from "@/lib/styles";
import { selectableClass, selectableStyle } from "../selectable";
import { RenderBlock, type Ctx } from "./blocks";

/** Paper texture overlays. Static, subtle, and never interactive. */
function TextureLayer({ texture }: { texture: Texture }) {
  if (texture === "none") return null;
  const cls = { parchment: "tex-parchment", dots: "tex-dots opacity-[.06]", grain: "tex-grain opacity-[.08]", scanlines: "tex-scanlines opacity-[.18]" }[texture];
  return <div className={`pointer-events-none absolute inset-0 rounded-[inherit] ${cls}`} aria-hidden />;
}

/** The letter's frame, drawn from style tokens. Letters never use the app's hand-drawn outline. */
function FrameLayer({ frame }: { frame: Frame }) {
  const inset = "pointer-events-none absolute inset-3 sm:inset-4";
  switch (frame) {
    case "ornate": {
      const lozenge = "absolute h-[7px] w-[7px] rotate-45 -translate-x-1/2 -translate-y-1/2 bg-[var(--c-accent)]";
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 rounded-[2px] border border-[var(--c-accent)] opacity-80" />
          <div className="absolute inset-[4px] rounded-[1px] border-[0.5px] border-[var(--c-accent)] opacity-50" />
          <span className={`${lozenge} left-0 top-0`} /><span className={`${lozenge} left-full top-0`} />
          <span className={`${lozenge} left-0 top-full`} /><span className={`${lozenge} left-full top-full`} />
        </div>
      );
    }
    case "rule":
      return <div className={`${inset} rounded-[2px] border border-[var(--c-accent)] opacity-60`} aria-hidden />;
    case "glow":
      return <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgb(255_255_255/.08)] ring-1 ring-inset ring-white/10" aria-hidden />;
    case "pixel":
      return <div className={`${inset} rounded-[4px] border-4 border-[var(--c-ink)] shadow-[inset_0_0_0_4px_var(--c-paper),inset_0_0_0_6px_var(--c-accent)]`} aria-hidden />;
    case "groovy":
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 rounded-[30px] border-4 border-[var(--c-accent)]" />
          <div className="absolute inset-[9px] rounded-[22px] border-2 border-[var(--c-wax)]" />
        </div>
      );
    case "none":
    case "soft": // shape only (rounded corners), no lines
      return null;
  }
}

type Props = {
  card: Card;
  shareUrl: string;
  /** Editor mode: blocks are tappable, inert, and empty ones show placeholders. */
  selected?: string | null;
  onSelect?: (id: string, focus?: Focus) => void;
  /** Keeps the selection without showing it (the panel is on something else). */
  quiet?: boolean;
  /** What's missing, marked right where it goes. Tapping the mark opens that very field. */
  todo?: Suggestion[];
  /** Show placeholders for empty blocks without being editable (previews). */
  ghosts?: boolean;
  className?: string;
  style?: Resolved; // pass when already resolved by the parent
  /** Render for an image/print: no buttons, maps, embeds or live counters. */
  flat?: boolean;
  guestName?: string;
  /** On a guest's page: where RSVP answers are recorded for the host. */
  rsvpKey?: Ctx["rsvpKey"];
  /** The letter is the page (a guest's): its first title is the page's h1. */
  isPage?: boolean;
};

/** The letter: a sheet of paper in its style, stacking typed blocks. */
export function CardView({ card, shareUrl, selected, onSelect, quiet, todo, ghosts, className = "", style, flat = false, guestName, rsvpKey, isPage = false }: Props) {
  const s = style ?? cardStyle(card);
  const place = card.blocks.find((b) => b.type === "place");
  const ctx: Ctx = {
    card, style: s, title: cardTitle(card, guestName), shareUrl, flat, guestName, rsvpKey, editing: !!onSelect,
    pageTitle: isPage ? card.blocks.find((b) => b.type === "heading" && b.text.trim())?.id : undefined,
    where: place?.type === "place" ? place.address.trim() || undefined : undefined,
  };
  const selRef = useRef<HTMLDivElement>(null);
  const ui = useUI();

  // Keep the block being edited visible above the bottom sheet. Beside a side panel, nothing covers it.
  useEffect(() => {
    selRef.current?.scrollIntoView({ behavior: "smooth", block: matchMedia("(min-width: 64rem)").matches ? "nearest" : "center" });
  }, [selected]);

  return (
    <article
      lang={card.lang}
      style={styleVars(s)}
      className={`print-card relative mx-auto w-full max-w-[36rem] overflow-hidden ${RADIUS[s.frame]} shadow-[0_1px_2px_rgb(0_0_0/.08),0_2px_6px_-2px_rgb(0_0_0/.08),0_24px_48px_-20px_rgb(0_0_0/.35)] ${className}`}
    >
      <TextureLayer texture={s.texture} />
      <FrameLayer frame={s.frame} />
      <div className="relative space-y-8 px-8 py-14 sm:px-14 sm:py-16">
        {card.blocks.map((b) => {
          if (!onSelect) return <RenderBlock key={b.id} b={b} ctx={ctx} ghost={ghosts} />;
          const on = selected === b.id && !quiet;
          const fix = todo?.find((s) => s.blockId === b.id);
          // an empty block already says what goes there
          const mark = fix && !isEmpty(b, card) ? fix : undefined;
          return (
            <div
              key={b.id}
              ref={selected === b.id ? selRef : undefined}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              // its name is its kind, then what it shows ("Date Saturday 17 October"): the content is inert,
              // so it's read through aria-labelledby, which reaches it anyway
              aria-labelledby={`${b.id}-kind ${b.id}-body${mark ? ` ${b.id}-todo` : ""}`}
              onClick={(e) => onSelect(b.id, (e.target as Element).closest("[data-todo]") ? mark?.focus : undefined)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(b.id, mark?.focus))}
              className={`-mx-3 scroll-my-24 px-3 py-2 ${selectableClass(on)}`}
              style={selectableStyle(on)}
            >
              <span id={`${b.id}-kind`} className="sr-only">{ui.blocks[b.type]}</span>
              <div id={`${b.id}-body`} inert><RenderBlock b={b} ctx={ctx} ghost /></div>
              {mark && (
                <div className="mt-3 text-center">
                  <span id={`${b.id}-todo`} data-todo className="inline-flex min-h-9 items-center gap-1.5 rounded-md border-2 border-dashed px-3 font-hand text-base" style={{ borderColor: "var(--c-accent)", color: "var(--c-ink)" }}>
                    {mark.adds ? <Plus size={16} aria-hidden /> : <PencilLine size={15} aria-hidden />} {mark.label}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
