"use client";

import { useEffect, useState } from "react";
import { lookKey, placeOf, type Look } from "@/lib/closure/look";
import type { Cloth, ZipMetal } from "@/lib/closure/model";
import { ROOM } from "./motion";
import { BARS_H, BARS_Y, TICKET, TICKET_BARS, TICKET_BODY, TICKET_STUB, ticketLayout, type Line, type TicketText, type TicketView } from "@/lib/closure/ticket";

/** What a foil hides: the day, the occasion's drawing (a file in public/closure) or a picture. */
export type Under = { kind: "date"; day: number; month: string; year: number } | { kind: "art"; file: string } | { kind: "image"; src: string };
/**
 * What closes an envelope, ready to draw. The ticket is drawn here; a sticker is a picture made elsewhere (`src`, usePicture).
 * A zip, a ribbon and a foil are drawn by components/extras: `src` is their still picture over the envelope and its ROOM.
 */
export type ClosureModel = { type: "none" } | { type: "ticket"; color: string; text: TicketText } | { type: "sticker"; look: Look; src?: string | null }
  | { type: "zip"; tape: string; metal: ZipMetal; charms: Look[]; srcs?: (string | null)[]; src?: string | null }
  | { type: "ribbon"; cloth: Cloth; color: string; text: string; src?: string | null }
  | { type: "scratch"; color: string; under: Under; src?: string | null };
/** Drawn by components/extras, over the envelope and the room round it. */
export const isDrawn = (c: ClosureModel): c is Extract<ClosureModel, { type: "zip" | "ribbon" | "scratch" }> => c.type === "zip" || c.type === "ribbon" || c.type === "scratch";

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
  if (isDrawn(closure)) return closure.src ? <image data-closure-still href={closure.src} x={-ROOM} y={-ROOM} width={300 + 2 * ROOM} height={200 + 2 * ROOM} /> : null;
  if (closure.type !== "sticker" || !closure.src) return null;
  const { x, y, size } = placeOf(closure.look);
  return <image data-closure-still href={closure.src} x={x - size / 2} y={y - size / 2} width={size} height={size} />;
}

/**
 * The sticker's picture, or a zip's charms. On a letter that has been sent, the server's (small, and kept for good under
 * its own name); on a draft, drawn here by the same engine, which is only loaded then.
 */
function useLooks(looks: Look[], letterId?: string): (string | null)[] {
  const key = looks.map(lookKey).join(",");
  const [made, setMade] = useState<{ key: string; src: (string | null)[] } | null>(null);
  useEffect(() => {
    if (!looks.length || letterId) return;
    let live = true;
    import("@/lib/closure/raster.client").then((m) => Promise.all(looks.map((l) => m.drawn(l).catch(() => null)))).then((src) => live && setMade({ key, src }), () => live && setMade(null));
    return () => { live = false; };
  }, [key, letterId]); // eslint-disable-line react-hooks/exhaustive-deps -- the key is the looks
  if (letterId) return looks.map((l, i) => `/c/${letterId}/closure.webp?v=${lookKey(l)}${i ? `&i=${i}` : ""}`);
  return looks.map((_, i) => made?.src[i] ?? null); // until the next ones are drawn, the last ones stay
}

export function usePicture(closure: ClosureModel, letterId?: string): string | null {
  return useLooks(closure.type === "sticker" ? [closure.look] : [], letterId)[0] ?? null;
}
export const useCharms = (closure: ClosureModel, letterId?: string) => useLooks(closure.type === "zip" ? closure.charms : [], letterId);
