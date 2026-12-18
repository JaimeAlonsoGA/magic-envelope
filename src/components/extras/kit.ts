/**
 * What the envelope's new things are drawn with: canvases in the envelope's own units (300×200, with ROOM around it
 * for what leaves), pictures and fonts that arrive once, and drawings made once however many envelopes show them.
 */
import { displayImageSrc } from "@/lib/media";
import { ROOM } from "../closure/motion";
import type { Box } from "./gl";

export { ROOM };
export const BOX: Box = { x: -ROOM, y: -ROOM, w: 300 + 2 * ROOM, h: 200 + 2 * ROOM };

export const cv = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const x2 = (c: HTMLCanvasElement) => c.getContext("2d")!;

/** A canvas covering the envelope and the room round it, ready to draw on in envelope units. */
export type Board = { c: HTMLCanvasElement; open(): CanvasRenderingContext2D | null };
/** On the page: as sharp as the screen, and as large as it is laid out. `width`: for a canvas that is not on one. */
export function board(c: HTMLCanvasElement, width?: number): Board {
  return {
    c,
    open() {
      const w = width ?? Math.round(c.offsetWidth * Math.min(2, Math.max(1.25, devicePixelRatio || 1)));
      if (!w) return null;
      const h = Math.round((w * BOX.h) / BOX.w), x = c.getContext("2d")!;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const k = w / BOX.w;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, ROOM * k, ROOM * k);
      return x;
    },
  };
}
/** Off the page, for a still picture of it. */
export const offscreen = (width = 720) => board(cv(width, (width * BOX.h) / BOX.w), width);

const pics = new Map<string, Promise<HTMLImageElement>>();
export function picture(src: string) {
  const at = src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/closure/") ? src : displayImageSrc(src);
  let p = pics.get(at);
  if (!p) {
    p = (async () => { const i = new Image(); i.crossOrigin = "anonymous"; i.src = at; await i.decode(); return i; })();
    pics.set(at, p); p.catch(() => pics.delete(at));
    if (pics.size > 80) pics.delete(pics.keys().next().value!);
  }
  return p;
}
export const art = (file: string) => picture(`/closure/${file}.webp`);
export const family = (id: string) => getComputedStyle(document.documentElement).getPropertyValue(`--font-${id}`) || "serif";
export async function font(id: string, weight = 400, text = "Aa") { const f = family(id); await document.fonts.load(`${weight} 40px ${f}`, text).catch(() => {}); return f; }

const kept = new Map<string, Promise<HTMLCanvasElement>>();
/** The same drawing is made once, however many envelopes show it. */
export function once(key: string, make: () => Promise<HTMLCanvasElement> | HTMLCanvasElement) {
  let p = kept.get(key);
  if (!p) { p = Promise.resolve().then(make); kept.set(key, p); p.catch(() => kept.delete(key)); if (kept.size > 120) kept.delete(kept.keys().next().value!); }
  return p;
}
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
