"use client";

import { hasContent } from "@/lib/blocks";
import { cardStyle } from "@/lib/envelope";
import type { Card } from "@/lib/model";
import { SITE_URL } from "@/lib/site";
import { RADIUS } from "@/lib/styles";
import { CardView } from "./card-view";

/** Nothing in a preview moves, loads a map or can be tapped, and what's far below the cut isn't drawn. */
const still = (card: Card): Card => ({
  ...card,
  blocks: card.blocks.filter((b) => b.type !== "music" && b.type !== "countdown").slice(0, 9).map((b) => ("interactive" in b ? { ...b, interactive: false } : b)),
});

/**
 * The top of an invitation, always at the same height: `--h` (how much of it shows) and `--z` (its scale) come
 * from the grid it is in. A longer one fades into its own paper at the cut; a shorter one is a whole sheet with
 * its words centred.
 */
export function CardPreview({ card, className = "" }: { card: Card; className?: string }) {
  const s = cardStyle(card);
  return (
    <div data-preview inert className={`pointer-events-none h-[var(--h)] ${className}`}>
      <div className={`relative h-[var(--in)] overflow-hidden [--in:calc(var(--h)/var(--z))] [zoom:var(--z)] ${RADIUS[s.frame]}`}>
        <div className="relative">
          <CardView card={still(card)} style={s} shareUrl={SITE_URL} ghosts={!hasContent(card)} className="flex min-h-[var(--in)] !max-w-none flex-col justify-center !shadow-none" />
          {/* as tall as what's cut off, up to a point: nothing at all when everything fits */}
          <div data-fade aria-hidden className="absolute inset-x-0 [--fade:min(6rem/var(--z),(100%-var(--in))*99)] top-[calc(var(--in)-var(--fade))] h-[var(--fade)]" style={{ background: `linear-gradient(transparent, ${s.paper} 92%)` }} />
        </div>
        <div aria-hidden className="absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-ink/15" />
      </div>
    </div>
  );
}
