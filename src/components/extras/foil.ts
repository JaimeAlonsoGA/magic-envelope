/**
 * The foil to scratch: a round label on the flap with a metal foil over it. Rubbed, it shows the day, the occasion's
 * drawing or a picture; once half of it is gone, the label peels off and the envelope opens.
 */
import { shade } from "@/lib/color";
import type { Motion } from "../closure/motion";
import type { Under } from "../closure/still";
import { draw } from "./gl";
import { BOX, art, cv, font, once, picture, x2, type Board } from "./kit";
import { clamp, part, peeled, rnd } from "./mesh";

const D = 104, S = 6, R = 51, r = 42.5; // the label, its pixels a unit, its outer edge and the foil's
const C = { x: 150, y: 100 };

export type Ink = { sky: string; glow: string; ink: string };
/** What's under the foil: the day, the photo or the occasion's own picture. */
async function prize(what: Under, acc: Ink) {
  const n = D * S;
  return once(`prize:${JSON.stringify(what)}:${JSON.stringify(acc)}`, async () => {
    const t = cv(n, n), x = x2(t), q = n / 2, u = S;
    // the label: a wavy die-cut edge and a printed ring
    x.beginPath(); for (let i = 0; i <= 480; i++) { const a = (i / 480) * Math.PI * 2, k = (R - 1.2 + 1.2 * Math.cos(a * 28)) * u; x.lineTo(q + k * Math.cos(a), q + k * Math.sin(a)); } x.closePath();
    x.fillStyle = "#fffaf0"; x.fill(); x.save(); x.clip();
    x.strokeStyle = acc.ink; x.lineWidth = 0.7 * u; x.beginPath(); x.arc(q, q, (r + 3.6) * u, 0, 7); x.stroke();
    x.fillStyle = acc.ink; for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; x.beginPath(); x.arc(q + (r + 5.8) * u * Math.cos(a), q + (r + 5.8) * u * Math.sin(a), 0.45 * u, 0, 7); x.fill(); }
    x.beginPath(); x.arc(q, q, (r + 0.8) * u, 0, 7); x.clip();
    const g = x.createRadialGradient(q, q * 0.9, 0, q, q, r * u); g.addColorStop(0, acc.glow); g.addColorStop(1, acc.sky); x.fillStyle = g; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 28; i++) { x.fillStyle = "rgb(255 255 255 / .22)"; const a = (i / 28) * Math.PI * 2; x.beginPath(); x.moveTo(q, q); x.arc(q, q, n, a, a + Math.PI / 28); x.fill(); }
    if (what.kind === "image") {
      const im = await picture(what.src), k = Math.max((2 * r * u) / im.naturalWidth, (2 * r * u) / im.naturalHeight) * 1.02; x.drawImage(im, q - (im.naturalWidth * k) / 2, q - (im.naturalHeight * k) * 0.46, im.naturalWidth * k, im.naturalHeight * k);
    } else if (what.kind === "date") {
      const f = what;
      const face = await font("bebas", 400, "0123456789"); x.fillStyle = acc.ink; x.textAlign = "center"; x.textBaseline = "alphabetic";
      x.font = `${58 * u}px ${face}`; x.fillText(String(f.day), q, q + 16 * u); x.font = `${16.5 * u}px ${face}`; x.letterSpacing = `${1.5 * u}px`; x.fillText(f.month, q + 0.7 * u, q + 31 * u);
      x.font = `${11 * u}px ${face}`; x.fillText(String(f.year), q + 0.7 * u, q - 27 * u);
    } else { const im = await art(what.file); x.shadowColor = "rgb(0 0 0 / .25)"; x.shadowBlur = 14; x.shadowOffsetY = 9; x.drawImage(im, q - 28 * u, q - 28 * u, 56 * u, 56 * u); }
    x.restore();
    return t;
  });
}
/** The foil, with the fine engine-turned lines of a lottery ticket pressed in. */
const metal = (color: string) => once(`foil:${color}`, () => {
  const n = D * S, t = cv(n, n), x = x2(t), q = n / 2;
  x.beginPath(); x.arc(q, q, r * S, 0, 7); x.fillStyle = color; x.fill(); x.clip();
  for (const [c, o] of [[shade(color, -0.34), 0], [shade(color, 0.5), 2.2]] as const) for (let k = 0; k < 24; k++) { x.strokeStyle = c; x.globalAlpha = 0.6; x.lineWidth = 1.7; x.beginPath(); for (let i = 0; i <= 260; i++) { const a = (i / 260) * Math.PI * 2, m = (r * 0.66 + r * 0.31 * Math.sin(a * 8 + (k / 24) * Math.PI * 2)) * S; x.lineTo(q + m * Math.cos(a) + o * 0.4, q + m * Math.sin(a) + o); } x.stroke(); }
  x.globalAlpha = 0.9;
  for (const [c, o] of [[shade(color, -0.4), 0], [shade(color, 0.6), 1.8]] as const) { x.strokeStyle = c; x.lineWidth = 2.4; x.beginPath(); x.arc(q, q + o, (r - 2.2) * S, 0, 7); x.stroke(); }
  return t;
});

// a coin's way across it: the first rub is already there, the rest goes to and fro
const FIRST: [number, number][] = [[-27, 17], [-12, 2], [4, -10], [-13, 14], [2, 3], [17, -12], [-2, 12], [10, 6], [24, -6]];
const ZIG: [number, number][] = [];
for (let i = 0; i < 16; i++) { const y = -39 + i * 5.3, w = Math.sqrt(Math.max(0, (r + 2) ** 2 - y * y)); ZIG.push([(i % 2 ? w : -w), y + (i % 2 ? 5 : -3)]); }
const along = (pts: [number, number][], t: number): [number, number] => { const q = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), k = q - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };

export async function foil(o: { under: Under; color: string; ink: Ink }, top: Board): Promise<Motion> {
  const color = o.color;
  const [base, sheet] = await Promise.all([prize(o.under, o.ink), metal(color)]);
  const n = D * S, live = cv(n, n), lx = x2(live), mine = cv(n, n), mx = x2(mine);
  const back = await once("label-back", () => { const t = cv(n, n), x = x2(t); x.beginPath(); x.arc(n / 2, n / 2, R * S, 0, 7); x.fillStyle = "#efeadf"; x.fill(); return t; });
  /** One rub: a coin's edge, never clean. */
  const rub = (x: CanvasRenderingContext2D, a: [number, number], b: [number, number], seed: number, wide = 4.6) => {
    const q = n / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(2, Math.ceil(l / 1.1)); x.fillStyle = "#000";
    for (let i = 0; i <= m; i++) { const t = i / m, w = wide * (0.8 + 0.34 * rnd(seed * 31 + i)), dx = (rnd(seed * 17 + i) - 0.5) * 1.5, dy = (rnd(seed * 23 + i) - 0.5) * 1.5; x.beginPath(); for (let k = 0; k < 9; k++) { const g = (k / 9) * Math.PI * 2, ww = w * (0.78 + 0.4 * rnd(seed * 7 + i * 3 + k)); x.lineTo(q + (a[0] + (b[0] - a[0]) * t + dx + ww * Math.cos(g)) * S, q + (a[1] + (b[1] - a[1]) * t + dy + ww * Math.sin(g)) * S); } x.fill(); }
  };
  let strokes = 0, last = "";
  const mask = (p: number) => {
    const first = clamp(p / 0.1), far = clamp((p - 0.1) / 0.5), key = `${first.toFixed(3)}:${far.toFixed(3)}:${strokes}`;
    if (key === last) return; last = key;
    lx.globalCompositeOperation = "copy"; lx.drawImage(sheet, 0, 0); lx.globalCompositeOperation = "destination-out";
    lx.drawImage(mine, 0, 0);
    if (first > 0) for (let i = 0, m = Math.ceil(first * 20); i < m; i++) rub(lx, along(FIRST, i / 20), along(FIRST, Math.min(first, (i + 1) / 20)), i + 1, 4);
    if (far > 0) for (let i = 0, m = Math.ceil(far * 70); i < m; i++) rub(lx, along(ZIG, i / 70), along(ZIG, Math.min(far, (i + 1) / 70)), i + 40, 5.4);
    lx.globalCompositeOperation = "source-over";
  };
  const bits = Array.from({ length: 46 }, (_, i) => ({ t: 0.13 + (i / 46) * 0.5, x: (rnd(i + 3) - 0.5) * 9, v: (rnd(i + 9) - 0.5) * 60, z: 0.9 + rnd(i + 21) * 1.7, s: rnd(i + 40) * 9 }));
  return {
    ms: 1500, rest: 0.1, lead: 0.82, pull: [40, 30],
    rub(x, y, from) {
      const a: [number, number] = [x - C.x, y - C.y], b = from ? [from[0] - C.x, from[1] - C.y] as [number, number] : a;
      if (Math.hypot(...a) > R + 12) return false;
      rub(mx, b, a, ++strokes, 5);
      const small = x2(cv(24, 24)); small.drawImage(mine, 0, 0, 24, 24); const d = small.getImageData(0, 0, 24, 24).data; let gone = 0, all = 0;
      for (let i = 0; i < 576; i++) if (Math.hypot((i % 24) - 11.5, Math.floor(i / 24) - 11.5) < 9.4) { all++; if (d[i * 4 + 3] > 110) gone++; }
      return gone / all > 0.52;
    },
    show(p, glint = 0) {
      const x = top.open(); if (!x || p >= 1) return;
      mask(p);
      const off = part(p, 0.68, 0.95), go = part(p, 0.84, 1), bare = p > 0.6;
      const at = { cx: C.x, cy: C.y, w: D, h: D, turn: -0.05, dir: 0.95, line: off > 0 ? R + 2 - off * (2 * R + 6) : 90, r: 8, nx: 40, ny: 40, lean: 2.6, move: [-18 * go, -26 * go, 30 * go] as [number, number, number] };
      x.globalAlpha = 1 - part(p, 0.88, 1);
      draw(x, BOX, [{ mesh: peeled({ ...at, z: 0.25 }), mat: { kind: "paper", front: base, back }, shadow: 0.9 }]);
      if (!bare) draw(x, BOX, [{ mesh: peeled({ ...at, z: 0.8 }), mat: { kind: "foil", front: live, live: true, glint: glint * 0.9 }, shadow: 0.55 }]);
      x.globalAlpha = 1;
      for (const b of bits) { const q = (p - b.t) / 0.34; if (q <= 0 || q >= 1) continue; const s = b.t < 0.1 ? along(FIRST, b.t / 0.1) : along(ZIG, (b.t - 0.1) / 0.5); x.save(); x.translate(C.x + s[0] + b.x + b.v * q * 0.5, C.y + s[1] - 10 * q + 120 * q * q); x.rotate(b.s + q * 8); x.globalAlpha = 1 - part(q, 0.6, 1); x.fillStyle = Math.sin(b.s + q * 24) > 0 ? shade(color, 0.45) : shade(color, -0.3); x.beginPath(); x.moveTo(-b.z, -b.z * 0.4); x.lineTo(b.z * 0.6, -b.z); x.lineTo(b.z, b.z * 0.5); x.lineTo(-b.z * 0.3, b.z * 0.8); x.fill(); x.restore(); }
    },
  };
}
