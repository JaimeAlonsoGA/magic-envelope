"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref, type RefObject } from "react";
import type { Bits } from "./confetti";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The confetti of an opening: over the whole screen, they burst out of the envelope as its flap lifts and come down
 * in front of the letter. With motion off they are simply there, at rest on the letter's lower corners.
 */
export function Confetti({ ref, bits, envelope, letter }: { ref: Ref<{ go: () => void }>; bits: Bits; envelope: HTMLElement; letter: RefObject<HTMLDivElement | null> }) {
  const air = useRef<HTMLCanvasElement>(null);
  const [rest, setRest] = useState(false);
  const fly = useRef<Promise<((t: number, env: { x: number; y: number; w: number }) => boolean) | null>>(null);
  useEffect(() => {
    if (still() || !air.current) return;
    fly.current = import("./confetti").then((m) => m.burst(bits, air.current!)).catch(() => null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- one opening

  useImperativeHandle(ref, () => ({
    go: () => {
      if (still()) return setRest(true);
      const r = envelope.getBoundingClientRect(), at = { x: r.left, y: r.top, w: r.width };
      air.current?.setAttribute("data-confetti", "flying");
      void fly.current?.then((f) => {
        if (!f) return;
        const t0 = performance.now() + 190;
        requestAnimationFrame(function next(n) {
          const t = (n - t0) / 1000;
          if (t < 0 || f(t, at)) requestAnimationFrame(next);
          else air.current?.remove();
        });
      });
    },
  }), [envelope]);

  useEffect(() => {
    if (!rest) return;
    const host = letter.current, c = document.createElement("canvas");
    if (!host) return;
    c.setAttribute("aria-hidden", "");
    c.setAttribute("data-confetti", "still");
    c.className = "pointer-events-none absolute inset-x-0 bottom-0 z-20 h-40 w-full";
    host.append(c);
    void import("./confetti").then((m) => m.resting(bits, c)).catch(() => {});
    return () => c.remove();
  }, [rest]); // eslint-disable-line react-hooks/exhaustive-deps -- once it's open

  return <canvas ref={air} data-confetti aria-hidden className="no-print pointer-events-none fixed inset-0 z-[60] h-full w-full" />;
}
