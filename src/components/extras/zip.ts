/**
 * The zip: woven tape and metal teeth along the flap's edge, and its charm. Pulled, two sliders part up the edges
 * and the flap is free. One half of the teeth lies on the pockets, the other on the flap, so each moves with its paper.
 */
import { shade } from "@/lib/color";
import { METAL_TINT } from "@/lib/extras/dress";
import type { ZipMetal } from "@/lib/closure/model";
import type { Motion } from "../closure/motion";
import { cv, once, picture, x2, type Board } from "./kit";
import { clamp, ease, lerp, part } from "./mesh";

/* The flap's own edge, from its left corner round the tip to the right one. */
const EDGE: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
{
  const raw: [number, number][] = [];
  for (let i = 0; i < 160; i++) raw.push([(137 * i) / 160, (110 * i) / 160]);
  for (let i = 0; i <= 20; i++) { const t = i / 20; raw.push([(1 - t) ** 2 * 137 + 2 * t * (1 - t) * 150 + t * t * 163, (1 - t) ** 2 * 110 + 2 * t * (1 - t) * 120 + t * t * 110]); }
  for (let i = 1; i <= 160; i++) raw.push([163 + (137 * i) / 160, 110 - (110 * i) / 160]);
  let s = 0;
  raw.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]);
    const a = raw[Math.max(0, i - 1)], b = raw[Math.min(raw.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    EDGE.push({ x: p[0], y: p[1], nx: -(b[1] - a[1]) / l, ny: (b[0] - a[0]) / l, s });
  });
}
const LONG = EDGE[EDGE.length - 1].s, MID = LONG / 2; // n points down and out, towards the pockets
const on = (s: number) => {
  const q = clamp(s, 0, LONG);
  let a = 0, b = EDGE.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (EDGE[m].s < q) a = m; else b = m; }
  const A = EDGE[a], B = EDGE[b], t = (q - A.s) / (B.s - A.s || 1);
  return { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), nx: lerp(A.nx, B.nx, t), ny: lerp(A.ny, B.ny, t) };
};

/** Anything in metal: a drawing becomes a height, and the height is lit (the sticker engine's idea, for free shapes). */
const cast = (key: string, w: number, h: number, u: number, tint: string, shape: (x: CanvasRenderingContext2D) => void, round = 2.2) => once(`cast:${key}:${tint}`, () => {
  const t = cv(w * u, h * u), x = x2(t), W = t.width, H = t.height;
  x.scale(u, u); shape(x);
  const im = x.getImageData(0, 0, W, H), d = im.data, g = new Float32Array(W * H);
  for (let i = 0; i < g.length; i++) g[i] = (d[i * 4 + 3] / 255) * (0.35 + 0.65 * (d[i * 4] / 255));
  let src = g;
  const r = Math.max(1, Math.round(round * u * 0.33));
  for (let k = 0; k < 3; k++) for (const [st, n, m] of [[1, W, H], [W, H, W]] as const) {
    const o = new Float32Array(src.length);
    for (let l = 0; l < m; l++) {
      const b = st === 1 ? l * W : l;
      let s = 0;
      for (let q = -r; q <= r; q++) s += src[b + clamp(q, 0, n - 1) * st];
      for (let q = 0; q < n; q++) { o[b + q * st] = s / (2 * r + 1); s += src[b + Math.min(n - 1, q + r + 1) * st] - src[b + Math.max(0, q - r) * st]; }
    }
    src = o;
  }
  const c = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16)), K = round * u * 1.5;
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) {
    const i = y * W + q;
    if (!d[i * 4 + 3]) continue;
    const gx = -(src[y * W + Math.min(W - 1, q + 1)] - src[y * W + Math.max(0, q - 1)]) * K, gy = -(src[Math.min(H - 1, y + 1) * W + q] - src[Math.max(0, y - 1) * W + q]) * K;
    const l = 1 / Math.hypot(gx, gy, 1), nx = gx * l, ny = gy * l, nz = l;
    const dif = Math.max(0, nx * -0.42 + ny * -0.62 + nz * 0.66), e = 0.5 + 0.5 * Math.sin((nx * 1.5 + ny * 2.4) * 2.3 + (q / W + y / H) * 1.3 + 2.1);
    const v = clamp(e * 0.62 + dif * 0.5 - 0.04), m = v < 0.5 ? 0.26 + v * 1.45 : 1, up = v < 0.5 ? 0 : (v - 0.5) * 1.35, sp = Math.max(0, nx * -0.23 + ny * -0.34 + nz * 0.91) ** 50 * 70;
    for (let k = 0; k < 3; k++) d[i * 4 + k] = c[k] * m + (252 - c[k]) * up + sp;
  }
  x.putImageData(im, 0, 0);
  return t;
});
const tooth = (tint: string) => cast("tooth", 5, 3.2, 14, tint, (x) => { x.fillStyle = "#bbb"; x.beginPath(); x.roundRect(0.2, 0.55, 4.4, 2.1, 0.7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.roundRect(2.5, 0.35, 2.2, 2.5, 0.9); x.fill(); }, 0.9);
const slider = (tint: string) => cast("slider", 22, 20, 12, tint, (x) => {
  x.fillStyle = "#b4b4b4"; x.beginPath(); x.moveTo(3, 2.5); x.quadraticCurveTo(11, -0.5, 19, 2.5); x.quadraticCurveTo(21.2, 9.5, 16.2, 17.6); x.quadraticCurveTo(11, 20.4, 5.8, 17.6); x.quadraticCurveTo(0.8, 9.5, 3, 2.5); x.fill();
  x.fillStyle = "#fff"; x.beginPath(); x.roundRect(8.2, 3.4, 5.6, 12.4, 2.6); x.fill(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.roundRect(9.9, 8.2, 2.2, 4.4, 1); x.fill();
}, 2);
const ring = (tint: string) => cast("ring", 12, 12, 12, tint, (x) => { x.strokeStyle = "#fff"; x.lineWidth = 1.7; x.beginPath(); x.arc(6, 6, 4.5, 0, 7); x.stroke(); }, 1.2);
const tab = (tint: string) => cast("tab", 10, 26, 12, tint, (x) => {
  x.fillStyle = "#ddd"; x.beginPath(); x.roundRect(1.2, 1, 7.6, 23.6, 3.6); x.fill(); x.globalCompositeOperation = "destination-out";
  x.beginPath(); x.roundRect(3.3, 2.8, 3.4, 4.6, 1.7); x.fill(); x.beginPath(); x.roundRect(3.5, 12, 3, 9.6, 1.5); x.fill();
}, 1.6);

export type ZipParts = { low: Board; high: Board; top: Board; inside?: Board };

/** The zip on its boards. `charms`: one or two pictures (two hang one from each slider). */
export async function zip(o: { tape: string; metal: ZipMetal; charms: string[] }, at: ZipParts): Promise<Motion> {
  const metal = METAL_TINT[o.metal], cloth = o.tape;
  const [T, SL, RI, TA, ...charms] = await Promise.all([tooth(metal), slider(metal), ring(metal), tab(metal), ...o.charms.map((c) => picture(c).catch(() => null))]);
  const pair = charms.length === 2;
  const N = Math.floor(LONG / 3.15);
  /** One side of it: the woven tape, its stitches and its teeth. side 1: the pockets', -1: the flap's. */
  const half = (x: CanvasRenderingContext2D | null, side: 1 | -1, reach: number) => {
    if (!x) return;
    x.save(); x.beginPath(); x.roundRect(0.3, 0.3, 299.4, 199.4, 6); x.clip();
    // behind each slider the two sides lean apart
    const gap = (s: number) => { const d = reach - Math.abs(s - MID); return d <= 0 ? 0 : (side < 0 ? 2.3 : 1.5) * ease(d / 16); };
    const line = (off: number) => { x.beginPath(); for (let i = 0; i < EDGE.length; i += 2) { const p = EDGE[i], k = side * (off + gap(p.s)); x.lineTo(p.x + p.nx * k, p.y + p.ny * k); } };
    x.lineJoin = "round"; x.lineCap = "butt";
    if (side > 0) { x.strokeStyle = "rgb(0 0 0 / .13)"; for (const w of [13, 11, 9]) { x.lineWidth = w; line(5.6); x.stroke(); } }
    for (const [col, w] of [[shade(cloth, -0.38), 8.6], [cloth, 7.8]] as const) { x.strokeStyle = col; x.lineWidth = w; line(4.2); x.stroke(); }
    x.strokeStyle = shade(cloth, 0.2); x.globalAlpha = 0.5; x.lineWidth = 7.4; x.setLineDash([0.45, 0.75]); line(4.2); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    x.strokeStyle = shade(cloth, -0.35); x.globalAlpha = 0.5; x.lineWidth = 0.5; line(5.4); x.stroke(); x.globalAlpha = 1;
    x.strokeStyle = shade(cloth, 0.62); x.lineWidth = 0.65; x.setLineDash([2.1, 1.3]); line(6.6); x.stroke(); x.setLineDash([]);
    for (let i = 0; i < N; i++) {
      const s = (i + (side > 0 ? 0.5 : 0)) * 3.15 + 1, p = on(s), k = side * gap(s), a = Math.atan2(-p.ny * side, -p.nx * side);
      x.save(); x.translate(p.x + p.nx * k, p.y + p.ny * k); x.rotate(a); x.globalAlpha = 0.28; x.fillStyle = "#000"; x.fillRect(-2.6, -0.5, 4.4, 2.4); x.globalAlpha = 1; x.drawImage(T, -3.25, -1.6, 5, 3.2); x.restore();
    }
    x.restore();
  };
  // the flap keeps its teeth on its inside too, drawn the right way up for the face that is turned over (craft.tsx)
  if (at.inside) { const x = at.inside.open(); if (x) { x.translate(0, 200); x.scale(1, -1); half(x, -1, MID); } }
  let last = -1;
  const run = (p: number) => part(p, 0, 0.86) ** 1.15;
  const show = (p: number) => {
    const t = run(p), reach = 10 + t * (MID - 14);
    if (Math.abs(reach - last) > 0.01 || p === 0) { half(at.high.open(), -1, reach - 2); half(at.low.open(), 1, reach - 2); last = reach; }
    const x = at.top.open();
    if (!x) return;
    const swing = Math.sin(p * 19) * 0.34 * part(p, 0, 0.1) * (1 - p * 0.75);
    const spots = ([-1, 1] as const).map((side) => { const s = on(MID + side * reach); return { side, x: s.x, y: s.y }; });
    const shadow = () => { const k = x.getTransform().a; x.shadowColor = "rgb(0 0 0 / .42)"; x.shadowBlur = 3 * k; x.shadowOffsetY = 1.5 * k; };
    for (const q of spots) { // the body, its nose towards the corner it runs to
      const a1 = on(MID + q.side * (reach + 1)), a0 = on(MID + q.side * (reach - 1)), a = Math.atan2(a1.y - a0.y, a1.x - a0.x);
      x.save(); x.translate(q.x, q.y); x.rotate(a + Math.PI / 2); shadow(); x.drawImage(SL, -8.6, -7.9, 17.2, 15.6); x.restore();
    }
    const hang = (gx: number, gy: number, a: number, im: CanvasImageSource | null, size: number) => {
      x.save(); x.translate(gx, gy); x.rotate(a); shadow();
      if (im) { x.drawImage(RI, -4.2, -1.4, 8.4, 8.4); x.drawImage(im, -size / 2, 2.6 - size * 0.1, size, size); x.drawImage(RI, 0, 70, 144, 74, -4.2, -1.4 + 4.08, 8.4, 4.32); } else x.drawImage(TA, -3.6, -2, 7.2, 18.7);
      x.restore();
    };
    if (pair) spots.forEach((q, i) => hang(q.x + q.side * 9 * (1 - t), q.y + 2, q.side * -0.12 * (1 - t) - swing * q.side, charms[i], 43));
    else { hang(spots[0].x, spots[0].y + 1, 0.5 * (1 - t) + swing, null, 0); hang(lerp(150, spots[1].x, Math.min(1, t * 6)), lerp(117, spots[1].y + 2, Math.min(1, t * 6)), -swing * 1.2, charms[0] ?? null, 58); }
  };
  show(0);
  return { ms: 1250, rest: 0.1, lead: 0.9, pull: [120, -80], show: (p) => show(p) };
}
