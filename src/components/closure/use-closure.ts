"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { haptic } from "@/lib/native";
import { inHand, type Motion } from "./motion";
import type { ClosureModel } from "./still";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where a finger is on the envelope, in its own units (300×200). */
const unit = (e: PointerEvent<HTMLElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 200]; };
/**
 * The closure under the guest's hand, once the envelope's back shows. It lies still until a pointer (or the keyboard)
 * is on it; then it teases, without words (a corner lifts, a crack starts, the stub comes loose), and goes back to
 * whole when the pointer leaves. It follows a finger, and comes off by itself on a tap or a key.
 */
export function useClosure(envelope: HTMLElement | null, closure: ClosureModel, onPull: () => void) {
  /** undefined: not known yet · null: nothing on this envelope to take off. */
  const [motion, setMotion] = useState<Motion | null | undefined>(undefined);
  /** `want`: a pointer or the keyboard is on it, so it teases. */
  const at = useRef({ p: 0, glint: 0, raf: 0, want: false, off: false });
  const drag = useRef<{ x: number; y: number; p: number; k: number; moved: boolean; last: [number, number] } | null>(null);

  useEffect(() => {
    if (!envelope) return;
    let live = true;
    const now = at.current;
    inHand(envelope, closure).then((m) => live && setMotion(m), () => live && setMotion(null));
    return () => { live = false; cancelAnimationFrame(now.raf); };
  }, [envelope]); // eslint-disable-line react-hooks/exhaustive-deps -- one envelope, one closure

  const show = useCallback((m: Motion, p: number, glint = at.current.glint) => { at.current.p = p; at.current.glint = glint; m.show(p, glint); }, []);
  const tween = useCallback((ms: number, step: (t: number) => void, done?: () => void) => {
    cancelAnimationFrame(at.current.raf);
    const t0 = performance.now();
    at.current.raf = requestAnimationFrame(function next(now) {
      const t = Math.min(1, Math.max(0, (now - t0) / Math.max(1, ms)));
      step(t);
      if (t < 1) at.current.raf = requestAnimationFrame(next); else done?.();
    });
  }, []);

  /** A little way open while it is wanted, and whole again after, from wherever it is. Nothing with reduced motion. */
  const tease = useCallback((m: Motion, on: boolean) => {
    const now = at.current;
    if (now.off || drag.current || still()) return;
    const from = now.p, to = on ? m.rest : 0;
    if (Math.abs(from - to) < 0.001 && (on || !now.glint)) return;
    // on the way open the light crosses it once; on the way back it goes where it was
    const lit = now.glint;
    tween(on ? 560 : 380, (t) => show(m, from + (to - from) * (on ? 1 - (1 - t) ** 3 : t * t * (3 - 2 * t)), on ? t : lit * (1 - t)));
  }, [show, tween]);

  // a pointer that came before the closure was ready
  useEffect(() => { if (motion && at.current.want) tease(motion, true); }, [motion, tease]);

  return useMemo(() => ({
    /** Does something hold the flap? */
    held: motion !== null,
    /** The pointer or the keyboard is on it (true) or has left (false). */
    hint: (on: boolean) => { at.current.want = on; if (motion) tease(motion, on); },
    /** The size changed: draw it again where it is. */
    redraw: () => { if (motion) show(motion, at.current.p); },
    /** Takes it off. `free` says when the flap may start. */
    takeOff: (free: () => void) => {
      const now = at.current;
      now.off = true;
      if (!motion || still()) return free();
      const from = now.p;
      let going = false;
      tween(motion.ms * (1 - from), (t) => {
        show(motion, from + (1 - from) * (1 - (1 - t) ** 1.6), 0);
        if (!going && now.p >= motion.lead) { going = true; haptic(); free(); }
      });
    },
    /** For the envelope: pulling opens it, letting go too soon puts it back. A click that ends a pull is not a tap. */
    grip: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (!motion || at.current.off || e.button) return;
        drag.current = { x: e.clientX, y: e.clientY, p: at.current.p, k: e.currentTarget.getBoundingClientRect().width / 300, moved: false, last: unit(e) };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!motion || at.current.off) return;
        if (!d) {
          if (e.pointerType !== "mouse" || still() || !at.current.want) return;
          const r = e.currentTarget.getBoundingClientRect();
          return show(motion, at.current.p, (e.clientX - r.left) / r.width);
        }
        const [dx, dy] = [e.clientX - d.x, e.clientY - d.y], [a, b] = motion.pull;
        if (!d.moved) { if (Math.hypot(dx, dy) < 6) return; d.moved = true; cancelAnimationFrame(at.current.raf); d.p = at.current.p; }
        // a foil is rubbed where the finger goes, and gives once half of it is off
        if (motion.rub) { const to = unit(e), done = motion.rub(to[0], to[1], d.last); d.last = to; show(motion, at.current.p); if (done) { drag.current = null; onPull(); } return; }
        // it comes off its own way, and whichever way it is pulled: nobody has to find out which
        const l = Math.hypot(a, b), by = Math.max((dx * a + dy * b) / l, Math.hypot(dx, dy) * 0.75) / d.k / l;
        if (!still()) show(motion, Math.min(motion.lead - 0.01, d.p + by * 0.8));
      },
      onPointerUp: () => {
        const d = drag.current;
        if (!d) return;
        setTimeout(() => { drag.current = null; }, 0); // after the click this press may still send
        if (!d.moved || !motion || motion.rub) return;
        const p = at.current.p;
        if (still() || p > Math.min(0.42, motion.lead * 0.62)) onPull();
        else { const to = at.current.want ? motion.rest : 0; tween(260, (t) => show(motion, to + (p - to) * (1 - t) ** 3)); }
      },
      onPointerCancel: () => { const d = drag.current; drag.current = null; if (d?.moved && motion && !at.current.off) show(motion, at.current.want ? motion.rest : 0); },
    },
    pulled: () => !!drag.current?.moved,
  }), [motion, tease, show, tween, onPull]);
}
