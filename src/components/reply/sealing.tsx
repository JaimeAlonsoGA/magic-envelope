"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import type { Card } from "@/lib/model";
import { CardView } from "../card/card-view";
import { playOpening } from "../card/reveal";
import { EnvelopeBack, LAYER } from "../craft";
import { useDrawn } from "../closure/use-drawn";

/** Plays an opening on from where it is, forwards. */
const forwards = (list: Animation[]) => { for (const a of list) { a.playbackRate = 1.25; a.play(); } return Promise.all(list.map((a) => a.finished)); };

/**
 * The letter goes into its envelope: the opening everybody knows (card/reveal.tsx), played backwards. Then it waits,
 * closed, with what can be done below it. `away`: it has been sent, and leaves. `reopen`: it opens again, forwards, and
 * `onOpened` says when the letter is out, to go on writing it.
 */
export function Sealing({ card, away, reopen = false, onOpened, children }: { card: Card; away: boolean; reopen?: boolean; onOpened?: () => void; children: ReactNode }) {
  const envelope = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const anims = useRef<Animation[]>([]);
  const [closed, setClosed] = useState(false);
  const env = useDrawn(envelopeOf(card)); // with the picture of what closes it
  useLayoutEffect(() => {
    const paper = sheet.current!.querySelector<HTMLElement>(".print-card")!;
    let on = true;
    const list = anims.current = playOpening(envelope.current!, paper);
    for (const a of list) { a.pause(); a.currentTime = a.effect!.getComputedTiming().endTime as number; a.playbackRate = -1.25; a.play(); }
    Promise.all(list.map((a) => a.finished)).then(() => on && setClosed(true), () => {});
    return () => { on = false; list.forEach((a) => a.cancel()); };
  }, []);
  // the same opening, forwards from wherever the closing got to
  const opened = useRef(onOpened);
  useLayoutEffect(() => { opened.current = onOpened; });
  useLayoutEffect(() => {
    if (!reopen) return;
    let on = true;
    forwards(anims.current).then(() => on && opened.current?.(), () => {});
    return () => { on = false; };
  }, [reopen]);
  useLayoutEffect(() => {
    if (!away) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = box.current!.animate(still ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none" }, { transform: "translateY(12px)", offset: 0.25 }, { transform: "translateY(-110dvh) rotate(-4deg)" }], { duration: still ? 160 : 620, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" });
    return () => a.cancel();
  }, [away]);
  return (
    <div className="relative h-dvh overflow-hidden">
      <div ref={box} className="absolute inset-0 flex items-center justify-center px-6 pb-32">
        <div className="w-[min(100%,32rem,56dvh)]" data-envelope={reopen ? "opening" : closed ? "closed" : "closing"}><EnvelopeBack ref={envelope} env={env} opener /></div>
      </div>
      <div ref={sheet} aria-hidden inert className={`relative px-3 pt-20 sm:px-6 ${closed && !reopen ? "invisible" : ""}`} style={{ zIndex: LAYER.letter }}>
        <CardView card={card} shareUrl="" style={cardStyle(card)} />
      </div>
      <div className={`absolute inset-x-0 bottom-0 flex min-h-40 flex-col items-center justify-center gap-3 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center transition-opacity duration-300 ${closed && !reopen ? "" : "opacity-0"}`} inert={!closed || reopen} style={{ zIndex: LAYER.flapClosed + 1 }}>
        {children}
      </div>
    </div>
  );
}
