"use client";

import { PencilLine, Plus } from "lucide-react";
import { useEffect, useRef } from "react";
import { cardTitle, isEmpty } from "@/lib/blocks";
import { cardStyle } from "@/lib/envelope";
import { useUI } from "@/lib/locale";
import type { Card } from "@/lib/model";
import type { Focus, Suggestion } from "@/lib/suggest";
import { RADIUS, styleVars, type Resolved } from "@/lib/styles";
import { selectableClass, selectableStyle } from "../selectable";
import { RenderBlock, type Ctx } from "./blocks";
import { FrameLayer, TextureLayer } from "./frame";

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

  // Keep the block being edited visible: in the middle of what the header and the bottom sheet leave free, or from
  // its top if it's taller than that. Beside a side panel, nothing covers it.
  useEffect(() => {
    const el = selRef.current, sheet = document.querySelector<HTMLElement>("[data-panel][role=dialog]");
    if (!el) return;
    if (!sheet) { el.scrollIntoView({ behavior: "smooth", block: matchMedia("(min-width: 64rem)").matches ? "nearest" : "center" }); return; }
    const box = el.getBoundingClientRect(), top = document.querySelector("header")?.offsetHeight ?? 0;
    const free = innerHeight - sheet.offsetHeight - top; // its height, not where it is: it's still coming up
    scrollBy({ top: box.top - top - Math.max(0, (free - box.height) / 2), behavior: "smooth" });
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
