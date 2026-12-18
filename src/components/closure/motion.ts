/**
 * How a closure comes off, at any point of its opening (p, 0 to 1): a sticker peels, wax breaks, a ticket's stub
 * tears along its holes. It only needs the finished picture, so a guest downloads this and not the engine.
 * The envelope's own opening (card/reveal.tsx) follows from `lead`.
 */
import { luminance, shade } from "@/lib/color";
import { TICKET } from "@/lib/closure/ticket";
import { placeOf } from "@/lib/closure/look";
import type { ClosureModel } from "./still";

export type Motion = {
  ms: number;
  /** How far, and where to, a finger goes to open it (envelope units, 300×200). */
  pull: [number, number];
  /** Where it waits: a corner already lifted asks to be pulled. */
  rest: number;
  /** When the flap may start to open. */
  lead: number;
  /** `glint`: where the light falls across it, 0 to 1. */
  show: (p: number, glint?: number) => void;
  /** For what is rubbed instead of pulled: a finger at (x, y) in envelope units, coming from `from`. True once it has given. */
  rub?: (x: number, y: number, from: [number, number] | null) => boolean;
};

type X = CanvasRenderingContext2D;
const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const part = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cv = (w: number, h = w) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

/** Room around the envelope for things to leave it, in its units. craft.tsx lays the canvases out with the same. */
export const ROOM = 90;
function paint(c: HTMLCanvasElement, fn: ((x: X) => void) | null) {
  const w = Math.round(c.offsetWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round((w * (200 + 2 * ROOM)) / (300 + 2 * ROOM));
  if (!w) return;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext("2d")!, k = w / (300 + 2 * ROOM);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h);
  x.setTransform(k, 0, 0, k, ROOM * k, ROOM * k);
  fn?.(x);
}
/** Every opaque pixel in one colour: the back of a sticker, the inside of the wax. */
function flat(src: HTMLCanvasElement, color: string) {
  const c = cv(src.width, src.height), x = c.getContext("2d")!;
  x.drawImage(src, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
/** With a soft contact shadow under it. */
function put(x: X, img: CanvasImageSource, a: number, b: number, s: number) {
  const k = x.getTransform().a;
  x.save();
  x.shadowColor = "rgb(0 0 0 / .3)"; x.shadowBlur = 2.2 * k; x.shadowOffsetY = 1.2 * k;
  x.drawImage(img, a, b, s, s);
  x.restore();
}

/* ───────────── Sticker ───────────── */

function sticker(img: HTMLCanvasElement, holo: boolean, metal: boolean, at: { x: number; y: number; size: number }, top: HTMLCanvasElement): Motion {
  const { x: cx, y: cy, size } = at, back = flat(img, metal ? "#e6e1d6" : "#f3f1ec"), dir = (-118 * Math.PI) / 180, ca = Math.cos(dir), sa = Math.sin(dir);
  // where it really starts, seen from the pull: a star and a heart don't fill their square alike
  const small = cv(48), q = small.getContext("2d")!;
  q.drawImage(img, 0, 0, 48, 48);
  const d = q.getImageData(0, 0, 48, 48).data;
  let from = 0;
  for (let i = 0; i < 48 * 48; i++) if (d[i * 4 + 3] > 128) from = Math.min(from, (((i % 48) / 48 - 0.47) * ca + (Math.floor(i / 48) / 48 - 0.47) * sa) * size);
  const face = cv(img.width, img.height), f = face.getContext("2d")!, lift = cv(8), B = 400;
  let lit = -1;
  const shine = (g: number) => {
    if (Math.abs(g - lit) < 0.004) return;
    lit = g;
    const n = img.width, o = (g * 2.4 - 0.7) * n;
    f.globalCompositeOperation = "copy"; f.drawImage(img, 0, 0); f.globalCompositeOperation = holo ? "overlay" : "screen";
    const b = f.createLinearGradient(o - n * 0.3, 0, o + n * 0.3, n * 0.35);
    (holo ? ["#808080", "#ff8ad4", "#ffe98a", "#8affd9", "#8ab4ff", "#808080"] : ["#000", "#000", metal ? "#8a7c58" : "#4a4a4a", "#000", "#000"]).forEach((c, i, all) => b.addColorStop(i / (all.length - 1), c));
    f.fillStyle = b; f.fillRect(0, 0, n, n);
    f.globalCompositeOperation = "destination-in"; f.drawImage(img, 0, 0);
  };
  const half = (t: X, fn: () => void) => { t.save(); t.translate(cx, cy); t.rotate(dir); fn(); t.restore(); };
  const peel = (x: X, p: number) => {
    const ext = ((Math.abs(ca) + Math.abs(sa)) * size) / 2, s = from + p * (ext * 1.03 - from), long = s - from + 1;
    x.save(); // still stuck
    half(x, () => { x.beginPath(); x.rect(s, -B, B * 2, B * 2); }); x.clip();
    put(x, face, cx - size / 2, cy - size / 2, size);
    x.restore();
    // lifted: its back, mirrored over the fold and rounded by light. Drawn apart, so the light stays inside it
    const m = x.getTransform();
    if (lift.width !== x.canvas.width || lift.height !== x.canvas.height) { lift.width = x.canvas.width; lift.height = x.canvas.height; }
    const t = lift.getContext("2d")!;
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, lift.width, lift.height); t.setTransform(m);
    half(t, () => { t.beginPath(); t.rect(s, -B, long, B * 2); t.clip(); t.translate(2 * s, 0); t.scale(-1, 1); t.rotate(-dir); t.drawImage(back, -size / 2, -size / 2, size, size); });
    t.globalCompositeOperation = "source-atop";
    half(t, () => {
      const g = t.createLinearGradient(s, 0, s + Math.max(9, Math.min(22, long)), 0);
      for (const [o, c] of [[0, "0 0 0 / .38"], [0.22, "0 0 0 / .05"], [0.42, "255 255 255 / .85"], [0.75, "255 255 255 / .1"], [1, "0 0 0 / .07"]] as const) g.addColorStop(o, `rgb(${c})`);
      t.fillStyle = g; t.fillRect(s, -B, B, B * 2);
    });
    const up = Math.min(1, p * 2), k = m.a;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    x.shadowColor = "rgb(0 0 0 / .34)"; x.shadowBlur = (3 + up * 7) * k; x.shadowOffsetX = ca * 3 * k * up; x.shadowOffsetY = (2 + up * 4) * k;
    // only where the lifted part can be: blurring all of the canvas is what a slow phone notices
    const r = size * 1.5 * k, l = Math.max(0, Math.round(m.a * (cx + ca * size * 0.7) + m.e - r)), u = Math.max(0, Math.round(m.d * (cy + sa * size * 0.7) + m.f - r)), w = Math.min(lift.width - l, Math.round(r * 2)), h = Math.min(lift.height - u, Math.round(r * 2));
    if (w > 0 && h > 0) x.drawImage(lift, l, u, w, h, l, u, w, h);
    x.restore();
  };
  return {
    ms: 820, pull: [ca * size * 1.15, sa * size * 1.15], rest: 0.14, lead: 0.72,
    show: (p, glint = 0) => {
      shine(glint);
      paint(top, p >= 1 ? null : (x) => {
        const go = part(p, 0.78, 1); // once it's off, it leaves with the hand that pulled it
        x.translate(14 * go, -22 * go); x.globalAlpha = 1 - part(p, 0.8, 1);
        if (p > 0.005) peel(x, Math.min(1, p / 0.86)); else put(x, face, cx - size / 2, cy - size / 2, size);
      });
    },
  };
}

/* ───────────── Wax ───────────── */

function wax(img: HTMLCanvasElement, tint: string, at: { x: number; y: number; size: number }, on: Record<"flap" | "pocket" | "top", HTMLCanvasElement>): Motion {
  const { x: cx, y: cy, size } = at, a0 = cx - size / 2, b0 = cy - size / 2;
  const crack = Array.from({ length: 17 }, (_, i) => [cx - 60 + i * 7.5, cy + (rnd(i + 21) - 0.5) * 9 + 3 * Math.sin(i * 0.9)] as const);
  const pale = flat(img, shade(tint, luminance(tint) < 0.05 ? 0.4 : 0.34)), dim = flat(img, "#000"); // the broken side shows the paler inside
  const half = (x: X, up: boolean, open: number) => {
    x.save();
    x.translate(cx, cy + (up ? -5 : 2.2) * open); x.rotate((up ? -0.05 : 0.025) * open); x.translate(-cx, -cy);
    for (const inner of [true, false]) {
      x.save(); x.beginPath();
      crack.forEach(([a, b]) => x.lineTo(a, b + (inner ? (up ? 1.5 : -1.5) : 0)));
      x.lineTo(cx + 70, cy + (up ? -80 : 80)); x.lineTo(cx - 70, cy + (up ? -80 : 80)); x.clip();
      if (!up && !inner) { x.globalAlpha = 0.16; for (const o of [2.4, 1.4]) x.drawImage(dim, a0, b0 + o, size, size); x.globalAlpha = 1; }
      x.drawImage(inner ? pale : img, a0, b0, size, size);
      x.restore();
    }
    x.restore();
  };
  let parts = false;
  return {
    ms: 620, pull: [0, -70], rest: 0.13, lead: 0.6,
    show: (p) => {
      const open = part(p, 0.28, 0.75);
      if (open === 0) {
        if (parts) { paint(on.flap, null); paint(on.pocket, null); parts = false; }
        return paint(on.top, (x) => {
          x.globalAlpha = 0.16; for (const o of [2.4, 1.4]) x.drawImage(dim, a0, b0 + o, size, size);
          x.globalAlpha = 1; x.drawImage(img, a0, b0, size, size);
          if (p < 0.02) return;
          const line = crack.filter(([a, b]) => Math.hypot(a - cx, b - cy) < size * 0.41), n = part(p, 0, 0.28) * (line.length - 1) + 1; // the crack runs across it
          x.lineJoin = "round";
          for (const [o, c, w] of [[0.7, shade(tint, 0.45), 0.8], [0, shade(tint, -0.75), 1.1]] as const) {
            x.strokeStyle = c; x.lineWidth = w; x.beginPath();
            line.slice(0, Math.ceil(n)).forEach(([a, b], i) => { const k = Math.min(1, n - i), [c0, d0] = line[Math.max(0, i - 1)]; x.lineTo(c0 + (a - c0) * k, d0 + (b - d0) * k + o); });
            x.stroke();
          }
        });
      }
      parts = true; // from here each half stays with its own paper
      paint(on.flap, (x) => half(x, true, open)); paint(on.pocket, (x) => half(x, false, open));
      paint(on.top, p >= 1 ? null : (x) => {
        for (let i = 0; i < 16; i++) {
          const t = part(p, 0.28, 1), v = (rnd(i + 60) - 0.5) * 60, z = 1.1 + 2.6 * rnd(i + 90);
          x.save(); x.globalAlpha = 1 - part(t, 0.6, 1); x.translate(cx - 34 + 68 * rnd(i + 5) + v * t, cy - 16 * t * (1 + rnd(i)) + 74 * t * t); x.rotate(i + t * 7 * (rnd(i + 3) - 0.5));
          x.fillStyle = i % 3 ? tint : shade(tint, 0.3); x.beginPath(); x.moveTo(-z, -z * 0.5); x.lineTo(z * 0.7, -z); x.lineTo(z, z * 0.6); x.lineTo(-z * 0.4, z); x.fill();
          x.restore();
        }
      });
    },
  };
}

/* ───────────── Ticket ───────────── */

function ticket(stub: SVGGElement): Motion {
  const { w, cut } = TICKET;
  return {
    ms: 620, pull: [34, 64], rest: 0.16, lead: 0.62,
    show: (p) => {
      // it gives from left to right, hanging from the last holes, then falls
      const q = part(p, 0, 0.62), go = part(p, 0.6, 1);
      stub.setAttribute("transform", p <= 0 ? "" : `translate(${w} ${cut}) rotate(${((0.46 * q + 0.5 * go) * 180) / Math.PI}) translate(${-w + 12 * go} ${70 * go * go - cut})`);
      stub.setAttribute("opacity", String(1 - part(p, 0.78, 1)));
    },
  };
}

/** Takes the closure lying on an open-able envelope in hand. Null if there is nothing to take off, or its picture never came. */
export async function inHand(envelope: HTMLElement, closure: ClosureModel): Promise<Motion | null> {
  if (closure.type === "ticket") {
    const stub = envelope.querySelector<SVGGElement>("[data-stub]");
    return stub && ticket(stub);
  }
  if (closure.type === "zip" || closure.type === "ribbon" || closure.type === "scratch") {
    const m = await (await import("../extras/hand")).drawnInHand(envelope, closure);
    if (m) envelope.querySelector("[data-closure-still]")?.setAttribute("visibility", "hidden"); // the canvases have it now
    return m;
  }
  if (closure.type !== "sticker" || !closure.src) return null;
  const pic = new Image();
  pic.src = closure.src;
  try { await pic.decode(); } catch { return null; }
  const img = cv(pic.naturalWidth, pic.naturalHeight), { look } = closure, at = placeOf(look);
  img.getContext("2d")!.drawImage(pic, 0, 0);
  const on = (n: string) => envelope.querySelector<HTMLCanvasElement>(`[data-closure=${n}]`)!;
  if (!on("top")) return null;
  const m = look.finish === "wax" ? wax(img, look.tint, at, { flap: on("flap"), pocket: on("pocket"), top: on("top") }) : sticker(img, look.finish === "holo", look.finish === "metal", at, on("top"));
  m.show(0);
  envelope.querySelector("[data-closure-still]")?.setAttribute("visibility", "hidden"); // the canvas has it now
  return m;
}
