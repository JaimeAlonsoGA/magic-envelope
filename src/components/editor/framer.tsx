"use client";

import { Move, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ASPECT, CENTRE, ZOOM_MAX, clampFocus, clampZoom, pan, type Focus } from "@/lib/framing";
import { focusIn } from "@/lib/image.client";
import { useUI } from "@/lib/locale";
import type { BlockOf } from "@/lib/model";
import { Photo } from "../card/photo";
import { SketchButton } from "../sketch";
import { Actions } from "../actions";
import { Choice } from "./field";

type B = BlockOf<"image">;
type Patch = Partial<Pick<B, "shape" | "size" | "focus" | "zoom">>;

/** The tallest the photo is drawn here, in rem; on a phone also a fifth of the screen, so in its sheet the shapes stay in sight above Reset and Done. */
const TALLEST = 17;

/** The shapes, drawn: each is what it makes. */
const SHAPE_ICON: Record<B["shape"], string> = {
  photo: "h-4 w-6 rounded-[3px] border-2 border-dashed",
  wide: "h-4 w-7 rounded-[3px] border-2",
  tall: "h-6 w-5 rounded-[3px] border-2",
  square: "h-5 w-5 rounded-[3px] border-2",
  round: "h-5 w-5 rounded-full border-2",
};
const SIZE_ICON = { s: "h-2.5 w-3", m: "h-3.5 w-5", l: "h-4.5 w-7" } as const;

/**
 * Framing a photo: the picture in its shape, moved by dragging it and brought closer with two fingers, the wheel,
 * the slider or the keyboard. The letter beside it changes as it does. Nothing is cut from the file.
 */
export function Framer({ b, src, set, onDone }: { b: B; src: string; set: (patch: Patch) => void; onDone: () => void }) {
  const ui = useUI();
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [moved, setMoved] = useState(false);
  const focus = b.focus ?? CENTRE, zoom = b.zoom ?? 1;
  // what it is now, between renders: a drag moves many times before the letter catches up; undo moves it too
  const now = useRef({ focus, zoom });
  useEffect(() => { now.current = { focus: { x: focus.x, y: focus.y }, zoom }; }, [focus.x, focus.y, zoom]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  /** The centre and no zoom are what a block has without them: left out, it stays plain. */
  const put = (f: Focus, z: number) => {
    const focus = clampFocus(f), zoom = clampZoom(z);
    now.current = { focus, zoom };
    set({ focus: focus.x === 50 && focus.y === 50 ? undefined : focus, zoom: zoom === 1 ? undefined : zoom });
  };
  const drag = (dx: number, dy: number, z = now.current.zoom) => {
    const el = box.current;
    if (!el || !natural) return;
    put(pan(now.current.focus, z, { dx, dy }, { w: el.clientWidth, h: el.clientHeight }, natural), z);
  };

  useEffect(() => {
    const i = img.current;
    if (i?.complete && i.naturalWidth) setNatural({ w: i.naturalWidth, h: i.naturalHeight });
  }, [src]);

  // the wheel brings it closer; a listener of its own, since React's can't stop the page from scrolling
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      put(now.current.focus, now.current.zoom * Math.exp(-e.deltaY * 0.0015));
      setMoved(true);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = pointers.current, was = p.get(e.pointerId);
    if (!was) return;
    const before = [...p.values()];
    p.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setMoved(true);
    if (p.size === 1) return drag(e.clientX - was.x, e.clientY - was.y); // the picture goes where the finger goes
    // two fingers: as far apart as they go, that much closer; where their middle goes, the picture goes
    const after = [...p.values()];
    const gap = (q: typeof after) => Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) || 1;
    const mid = (q: typeof after) => ({ x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 });
    const z = clampZoom(now.current.zoom * (gap(after) / gap(before)));
    const [m0, m1] = [mid(before), mid(after)];
    drag(m1.x - m0.x, m1.y - m0.y, z);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId); };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 3, { focus: f, zoom: z } = now.current;
    const by: Record<string, () => void> = {
      ArrowLeft: () => put({ ...f, x: f.x - step }, z), ArrowRight: () => put({ ...f, x: f.x + step }, z),
      ArrowUp: () => put({ ...f, y: f.y - step }, z), ArrowDown: () => put({ ...f, y: f.y + step }, z),
      "+": () => put(f, z + 0.1), "=": () => put(f, z + 0.1), "-": () => put(f, z - 0.1),
    };
    if (!by[e.key]) return;
    e.preventDefault();
    by[e.key]();
  };
  /** Back to how it came: held where the eye goes, not closer. */
  const reset = () => put(img.current && natural ? focusIn(img.current, natural.w, natural.h) : CENTRE, 1);

  const aspect = ASPECT[b.shape] ?? (natural ? natural.w / natural.h : 4 / 3);
  return (
    <div className="space-y-4">
      <div className="relative">
        <div ref={box} role="application" tabIndex={0} aria-label={ui.frame} aria-roledescription={ui.frame}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
          className="mx-auto max-w-full [--cap:20svh] sm:[--cap:45svh] cursor-grab touch-none rounded-sm outline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed active:cursor-grabbing"
          style={{ width: `min(100%, ${TALLEST * aspect}rem, calc(var(--cap) * ${aspect}))` }}>
          <Photo b={b} src={src} width="w-full" imgRef={img} onLoad={(i) => setNatural({ w: i.naturalWidth, h: i.naturalHeight })}
            className="shadow-[0_0_0_1px_rgb(0_0_0/.12)]" />
        </div>
        {/* what to do with it, without a word: it fades once it has been moved */}
        <span aria-hidden className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-300 ${moved ? "opacity-0" : "opacity-100"}`}>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white"><Move size={20} /></span>
        </span>
      </div>

      <label className="flex items-center gap-3">
        <ZoomOut size={18} aria-hidden className="shrink-0 opacity-70" />
        <input type="range" min={1} max={ZOOM_MAX} step={0.01} value={zoom} aria-label={ui.zoom}
          onChange={(e) => { put(now.current.focus, Number(e.target.value)); setMoved(true); }} className="w-full accent-current" />
        <ZoomIn size={18} aria-hidden className="shrink-0 opacity-70" />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Choice label={ui.shape} value={b.shape} onChange={(shape) => set({ shape })}
          options={(Object.keys(SHAPE_ICON) as B["shape"][]).map((s) => [s, <span key={s} className={`inline-block border-current ${SHAPE_ICON[s]}`} />, ui.shapes[s]])} />
        <Choice label={ui.size} value={b.size ?? (b.shape === "round" ? "m" : "l")} onChange={(size) => set({ size })}
          options={(["s", "m", "l"] as const).map((s) => [s, <span key={s} className={`inline-block rounded-[2px] bg-current ${SIZE_ICON[s]}`} />, ui.sizes[({ s: "md", m: "lg", l: "xl" } as const)[s]]])} />
      </div>

      {/* always in reach: held at the foot of a panel that scrolls, as a phone's sheet does */}
      <Actions fill className="sticky bottom-0 z-10 -mx-4 -mb-4 !w-[calc(100%+2rem)] bg-sheet px-4 pb-4 pt-3">
        <SketchButton onClick={reset}>{ui.frameReset}</SketchButton>
        <SketchButton tone="primary" onClick={onDone}>{ui.done}</SketchButton>
      </Actions>
    </div>
  );
}
