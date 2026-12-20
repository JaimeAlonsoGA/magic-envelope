import type { CSSProperties } from "react";
import type { BlockOf } from "./model";

/**
 * How a photo sits in its frame. Nothing is cut from the file: the block keeps the whole picture and says which point
 * stays in view (`focus`, in % across and down) and how close it is (`zoom`, 1 = it just fills the frame).
 *
 * The CSS is object-fit: cover with object-position at the focus, scaled about that same point. The picture's point
 * (x%, y%) then sits at (x%, y%) of the frame, so it is always in view, at any zoom, in any shape.
 */
export type Focus = { x: number; y: number };
export type ImageShape = BlockOf<"image">["shape"];
export type ImageSize = NonNullable<BlockOf<"image">["size"]>;

export const ZOOM_MAX = 4;
export const CENTRE: Focus = { x: 50, y: 50 };

/** Width over height of each shape; a photo keeps its own. */
export const ASPECT: Record<ImageShape, number | null> = { photo: null, wide: 16 / 9, tall: 4 / 5, square: 1, round: 1 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const clampZoom = (z: number) => clamp(Math.round(z * 100) / 100, 1, ZOOM_MAX);
export const clampFocus = ({ x, y }: Focus): Focus => ({ x: clamp(Math.round(x * 10) / 10, 0, 100), y: clamp(Math.round(y * 10) / 10, 0, 100) });

/** The size a round photo has when none is chosen is the one it always had: medium. Every other shape fills the width. */
export const sizeOf = (b: Pick<BlockOf<"image">, "shape" | "size">): ImageSize => b.size ?? (b.shape === "round" ? "m" : "l");

/** How wide the photo is in the letter. Round ones are measured, the rest are a part of the letter's width. */
export const WIDTH: Record<"round" | "other", Record<ImageSize, string>> = {
  round: { s: "w-32", m: "w-48", l: "w-72" },
  other: { s: "w-5/12", m: "w-2/3", l: "w-full" },
};

/** The picture inside its frame: where it is held and how close. */
export function framed(b: Pick<BlockOf<"image">, "focus" | "zoom">): CSSProperties {
  const { x, y } = b.focus ?? CENTRE, z = b.zoom ?? 1;
  return { objectPosition: `${x}% ${y}%`, ...(z > 1 ? { transform: `scale(${z})`, transformOrigin: `${x}% ${y}%` } : {}) };
}

/**
 * The focus after the picture is moved by (dx, dy) pixels (the way the finger went) in a frame of fw × fh, the picture being nw × nh.
 * The picture's left edge is at x·(fw − W), W its drawn width; moving it by dx moves x by −dx / (W − fw).
 */
export function pan(f: Focus, zoom: number, d: { dx: number; dy: number }, frame: { w: number; h: number }, natural: { w: number; h: number }): Focus {
  const k = Math.max(frame.w / natural.w, frame.h / natural.h) * zoom;
  const ox = natural.w * k - frame.w, oy = natural.h * k - frame.h;
  return clampFocus({ x: ox > 0.5 ? f.x - (d.dx / ox) * 100 : f.x, y: oy > 0.5 ? f.y - (d.dy / oy) * 100 : f.y });
}

/**
 * Where the eye goes in a picture, so a photo is framed well before anyone touches it: the centre of its detail,
 * with skin counted three times (people are what a letter's photo is of) and a pull towards the middle.
 * `rgba` is a small copy of the picture, w × h. Near the middle it says the middle, so a plain photo stays centred.
 */
export function focusOf(rgba: Uint8ClampedArray, w: number, h: number): Focus {
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  const energy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const g = Math.abs(lum[i + 1] - lum[i - 1]) + Math.abs(lum[i + w] - lum[i - w]);
      const [r, gr, b] = [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]];
      const skin = r > 95 && gr > 40 && b > 20 && r > gr && r > b && r - Math.min(gr, b) > 15 && Math.abs(r - gr) > 15;
      const dx = x / w - 0.5, dy = y / h - 0.5;
      energy[i] = (g + (skin ? 60 : 0)) * (1 - 0.8 * (dx * dx + dy * dy)) * (skin ? 3 : 1);
    }
  const sorted = Float32Array.from(energy).sort();
  const cut = sorted[Math.floor(sorted.length * 0.85)];
  let sx = 0, sy = 0, sum = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const e = energy[y * w + x];
      if (e <= cut || e <= 0) continue;
      sx += e * (x + 0.5); sy += e * (y + 0.5); sum += e;
    }
  if (!sum) return CENTRE;
  const f = { x: (sx / sum / w) * 100, y: (sy / sum / h) * 100 };
  // a few points off the middle are the middle: no one sees them, and the block stays plain
  return clampFocus({ x: Math.abs(f.x - 50) < 6 ? 50 : Math.round(f.x), y: Math.abs(f.y - 50) < 6 ? 50 : Math.round(f.y) });
}

/** The shape a new photo suits: standing up, it stands up; otherwise the shape it was given. */
export const shapeFor = (shape: ImageShape, w: number, h: number): ImageShape => (shape === "wide" && h > w * 1.1 ? "tall" : shape);
