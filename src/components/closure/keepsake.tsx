"use client";

import { closing } from "@/lib/closure/look";
import { cardStyle } from "@/lib/envelope";
import type { Card } from "@/lib/model";

/** Does this letter keep its sticker? Wax breaks and a ticket is torn, so only what was peeled off stays. */
export const keeps = (card: Card) => { const c = closing(card, cardStyle(card)); return c.type === "sticker" && c.look.finish !== "wax"; };

/** The sticker, stuck on a corner of the letter once it's open, and on what is downloaded or printed. */
export function Keepsake({ card, src, land = false, inside = false }: {
  card: Card; src: string | null;
  /** It lands as the letter settles. */
  land?: boolean;
  /** All of it within the paper, for a picture that ends where the letter does. */
  inside?: boolean;
}) {
  if (!src || !keeps(card)) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-[36rem]">
      {/* eslint-disable-next-line @next/next/no-img-element -- already the size it's shown at */}
      <img data-keepsake src={src} onError={(e) => { e.currentTarget.hidden = true; }} alt="" width={96} height={96}
        className={`absolute h-auto rotate-[9deg] ${inside ? "right-1.5 top-1.5 w-[4.75rem]" : "-right-2 -top-5 w-[5.25rem] drop-shadow-[0_2px_3px_rgb(0_0_0/.28)] sm:-right-6 sm:-top-7 sm:w-28"} ${land ? "keepsake-land" : ""}`} />
    </div>
  );
}
