"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { haptic } from "@/lib/native";
import { inHand, type Motion } from "./motion";
import type { ClosureModel } from "./still";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where a finger is on the envelope, in its own units (300×200). */
const unit = (e: PointerEvent<HTMLElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 200]; };
const WAIT = 700; // before it asks to be opened, as long as the flap of an envelope with nothing on it

/**
 * The closure under the guest's hand, once the envelope's back shows. It asks to be opened without words (a corner
 * lifts, a crack starts, the stub comes loose), follows a finger, and comes off by itself on a tap or a key.
 */
export function useClosure(envelope: HTMLElement | null, closure: ClosureModel, onPull: () => void) {
  /** undefined: not known yet · null: nothing on this envelope to take off. */
  const [motion, setMotion] = useState<Motion | null | undefined>(undefined);
  const at = useRef({ p: 0, glint: 0, raf: 0, timer: 0, asked: false, off: false });
  const drag = useRef<{ x: number; y: number; p: number; k: number; moved: boolean; last: [number, number] } | null>(null);

  useEffect(() => {
    if (!envelope) return;
    let live = true;
    const now = at.current;
    inHand(envelope, closure).then((m) => live && setMotion(m), () => live && setMotion(null));
    return () => { live = false; cancelAnimationFrame(now.raf); clearTimeout(now.timer); };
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

  const ask = useCallback((m: Motion) => {
    const now = at.current;
    clearTimeout(now.timer);
    if (now.asked || now.off || drag.current) return;
    now.asked = true;
    if (still()) return show(m, m.rest);
    // lifts a little more than it stays, while the light crosses it once
    tween(900, (t) => show(m, m.rest * (m.rub ? t : t < 0.5 ? 1.5 * (1 - (1 - 2 * t) ** 3) : 1.5 - 0.5 * (1 - (2 - 2 * t) ** 3)), t));
  }, [show, tween]);

  useEffect(() => {
    if (!motion) return;
    at.current.timer = window.setTimeout(() => ask(motion), still() ? 0 : WAIT);
    const now = at.current;
    return () => clearTimeout(now.timer);
  }, [motion, ask]);

  return useMemo(() => ({
    /** Does something hold the flap? */
    held: motion !== null,
    ask: () => { if (motion) ask(motion); },
    /** The size changed: draw it again where it is. */
    redraw: () => { if (motion) show(motion, at.current.p); },
    /** Takes it off. `free` says when the flap may start. */
    takeOff: (free: () => void) => {
      const now = at.current;
      now.off = true;
      clearTimeout(now.timer);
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
          if (e.pointerType !== "mouse" || still() || !at.current.asked) return;
          const r = e.currentTarget.getBoundingClientRect();
          return show(motion, at.current.p, (e.clientX - r.left) / r.width);
        }
        const [dx, dy] = [e.clientX - d.x, e.clientY - d.y], [a, b] = motion.pull;
        if (!d.moved) { if (Math.hypot(dx, dy) < 6) return; d.moved = true; clearTimeout(at.current.timer); cancelAnimationFrame(at.current.raf); at.current.asked = true; d.p = at.current.p; }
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
        else tween(260, (t) => show(motion, motion.rest + (p - motion.rest) * (1 - t) ** 3));
      },
      onPointerCancel: () => { const d = drag.current; drag.current = null; if (d?.moved && motion && !at.current.off) show(motion, motion.rest); },
    },
    pulled: () => !!drag.current?.moved,
  }), [motion, ask, show, tween, onPull]);
}
