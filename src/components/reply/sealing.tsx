"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import type { Card } from "@/lib/model";
import { CardView } from "../card/card-view";
import { playOpening } from "../card/reveal";
import { EnvelopeBack, LAYER } from "../craft";

/**
 * The letter goes into its envelope: the opening everybody knows (card/reveal.tsx), played backwards. Then it waits,
 * closed, with what can be done below it. `away`: it has been sent, and leaves.
 */
export function Sealing({ card, away, children }: { card: Card; away: boolean; children: ReactNode }) {
  const envelope = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const [closed, setClosed] = useState(false);
  useLayoutEffect(() => {
    const paper = sheet.current!.querySelector<HTMLElement>(".print-card")!;
    let on = true;
    const anims = playOpening(envelope.current!, paper);
    for (const a of anims) { a.pause(); a.currentTime = a.effect!.getComputedTiming().endTime as number; a.playbackRate = -1.25; a.play(); }
    Promise.all(anims.map((a) => a.finished)).then(() => on && setClosed(true), () => {});
    return () => { on = false; anims.forEach((a) => a.cancel()); };
  }, []);
  useLayoutEffect(() => {
    if (!away) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = box.current!.animate(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none" }, { transform: "translateY(12px)", offset: 0.25 }, { transform: "translateY(-110dvh) rotate(-4deg)" }], { duration: still ? 160 : 620, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    return () => a.cancel();
  }, [away]);
  return (
    <div className="relative h-dvh overflow-hidden">
      <div ref={box} className="absolute inset-0 flex items-center justify-center px-6 pb-32">
        <div className="w-[min(100%,32rem,56dvh)]" data-envelope={closed ? "closed" : "closing"}><EnvelopeBack ref={envelope} env={envelopeOf(card)} opener /></div>
      </div>
      <div ref={sheet} aria-hidden inert className={`relative px-3 pt-20 sm:px-6 ${closed ? "invisible" : ""}`} style={{ zIndex: LAYER.letter }}>
        <CardView card={card} shareUrl="" style={cardStyle(card)} />
      </div>
      <div className={`absolute inset-x-0 bottom-0 flex min-h-40 flex-col items-center justify-center gap-3 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center transition-opacity duration-300 ${closed ? "" : "opacity-0"}`} inert={!closed} style={{ zIndex: LAYER.flapClosed + 1 }}>
        {children}
      </div>
    </div>
  );
}
