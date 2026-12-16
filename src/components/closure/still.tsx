"use client";

import { useEffect, useState } from "react";
import { lookKey, placeOf, type Look } from "@/lib/closure/look";
import { BARS_H, BARS_Y, TICKET, TICKET_BARS, TICKET_BODY, TICKET_STUB, ticketLayout, type Line, type TicketText, type TicketView } from "@/lib/closure/ticket";

/** What closes an envelope, ready to draw. The ticket is drawn here; a sticker is a picture made elsewhere (`src`, usePicture). */
export type ClosureModel = { type: "none" } | { type: "ticket"; color: string; text: TicketText } | { type: "sticker"; look: Look; src?: string | null };

const Text = ({ lines, ink }: { lines: Line[]; ink: string }) => lines.map((l, i) => (
  <text key={i} x={TICKET.w / 2} y={l.y} textAnchor="middle" fontSize={l.size} fill={ink}>{l.text}</text>
));

/** A shadow made of the same shape, not a filter: a filter is its own layer, and slips off the flap as it turns. */
const Shade = ({ d }: { d: string }) => [1.7, 1.1, 0.5].map((y, i) => <path key={y} d={d} transform={`translate(0 ${y})`} fill={`rgb(0 0 0 / ${0.05 + i * 0.045})`} />);

/** The ticket, whole or one half of it (the stub is what tears off). */
export function Ticket({ view, half }: { view: TicketView; half?: "body" | "stub" }) {
  const t = ticketLayout(view);
  const turn = `translate(${TICKET.x} ${TICKET.y}) rotate(${TICKET.tilt} ${TICKET.w / 2} ${TICKET.h / 2})`;
  return (
    <g transform={turn} style={{ fontFamily: "var(--font-bebas)" }} data-ticket={half ?? "whole"}>
      {half !== "stub" && (
        <g>
          <Shade d={TICKET_BODY} />
          <path d={TICKET_BODY} fill={t.light} />
          <rect x={t.frame.x} y={t.frame.y} width={t.frame.w} height={t.frame.h} fill="none" stroke={t.ink} strokeOpacity=".5" strokeWidth=".6" />
          <Text lines={t.body} ink={t.ink} />
        </g>
      )}
      {half !== "body" && (
        <g data-stub>
          <Shade d={TICKET_STUB} />
          <path d={TICKET_STUB} fill={view.color} />
          <Text lines={t.stub} ink={t.ink} />
          {TICKET_BARS.map((b) => <rect key={b.x} x={b.x} y={BARS_Y} width={b.w} height={BARS_H} fill={t.ink} />)}
        </g>
      )}
    </g>
  );
}

/** The closure lying still, as part of the flap's own drawing. `body`: the stub is drawn apart, over everything. */
export function ClosureStill({ closure, body = false }: { closure: ClosureModel; body?: boolean }) {
  if (closure.type === "ticket") return <Ticket view={{ ...closure.text, color: closure.color }} half={body ? "body" : undefined} />;
  if (closure.type !== "sticker" || !closure.src) return null;
  const { x, y, size } = placeOf(closure.look);
  return <image data-closure-still href={closure.src} x={x - size / 2} y={y - size / 2} width={size} height={size} />;
}

/**
 * The sticker's picture. On a letter that has been sent, the server's (small, and kept for good under its own name);
 * on a draft, drawn here by the same engine, which is only loaded then.
 */
export function usePicture(closure: ClosureModel, letterId?: string): string | null {
  const look = closure.type === "sticker" ? closure.look : null, key = look ? lookKey(look) : "";
  const [made, setMade] = useState<{ key: string; src: string } | null>(null);
  useEffect(() => {
    if (!look || letterId) return;
    let live = true;
    import("@/lib/closure/raster.client").then((m) => m.drawn(look)).then((src) => live && setMade({ key, src }), () => live && setMade(null));
    return () => { live = false; };
  }, [key, letterId]); // eslint-disable-line react-hooks/exhaustive-deps -- the key is the look
  if (!look) return null;
  return letterId ? `/c/${letterId}/closure.webp?v=${key}` : made?.src ?? null; // until the next one is drawn, the last one stays
}
