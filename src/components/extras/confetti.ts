/**
 * Confetti: a few bits caught under the flap's edge before it opens, that burst out as it lifts and come down in front
 * of the letter. In the occasion's colours and shapes, or with its own drawings among them. With motion off they are
 * simply there, at rest on the letter's lower corners.
 */
import type { Bit } from "@/lib/extras/dress";
import { draw, STRIDE, hex } from "./gl";
import { art, BOX, cv, once, x2, type Board } from "./kit";
import { clamp, lerp, rnd, type V3 } from "./mesh";

export type Bits = { bits: Bit[]; tints: string[]; art: string[] };

const CELLS = ["round", "strip", "zig", "star", "heart", "petal", "art", "art2"] as const;
const atlas = (c: Bits) => once(`bits:${c.art.join(",")}`, async () => {
  const n = 128, t = cv(n * 8, n), x = x2(t); x.fillStyle = "#fff";
  const cell = (i: number, f: () => void) => { x.save(); x.translate((i + 0.5) * n, n / 2); f(); x.restore(); };
  cell(0, () => { x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fill(); });
  cell(1, () => x.fillRect(-18, -56, 36, 112));
  cell(2, () => { x.lineWidth = 20; x.strokeStyle = "#fff"; x.lineJoin = "miter"; x.beginPath(); [-50, -25, 0, 25, 50].forEach((y, i) => x.lineTo(i % 2 ? 20 : -20, y)); x.stroke(); });
  cell(3, () => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 26 : 58; x.lineTo(r * Math.cos(a), r * Math.sin(a) + 3); } x.fill(); });
  cell(4, () => { x.beginPath(); x.moveTo(0, 48); x.bezierCurveTo(-78, -6, -44, -62, 0, -26); x.bezierCurveTo(44, -62, 78, -6, 0, 48); x.fill(); });
  cell(5, () => { const g = x.createLinearGradient(0, -56, 0, 56); g.addColorStop(0, "#fff"); g.addColorStop(1, "#e2cfc9"); x.fillStyle = g; x.beginPath(); x.moveTo(0, 56); x.bezierCurveTo(-58, 18, -42, -44, -8, -54); x.quadraticCurveTo(0, -42, 8, -54); x.bezierCurveTo(42, -44, 58, 18, 0, 56); x.fill(); });
  const [a, b] = await Promise.all(c.art.slice(0, 2).map((f) => art(f).catch(() => null)));
  if (a) cell(6, () => x.drawImage(a, -62, -62, 124, 124));
  if (b) cell(7, () => x.drawImage(b, -62, -62, 124, 124));
  return t;
});

/** One bit of paper: a quad, a little curled, turned in space. */
function bit(out: number[], at: V3, size: number, cell: number, rot: V3, col: V3, curl = 0.35) {
  const [a, b, g] = rot, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  const turn = (x: number, y: number, z: number): V3 => { const y1 = y * ca - z * sa, z1 = y * sa + z * ca, x2 = x * cb + z1 * sb, z2 = -x * sb + z1 * cb; return [x2 * cg - y1 * sg, x2 * sg + y1 * cg, z2]; };
  const N = 4, row = (i: number) => { const v = (i / N) * 2 - 1, z = curl * (1 - v * v), n = turn(0, 2 * curl * v, 1), l = Math.hypot(...n); return [-1, 1].map((u) => { const p = turn(u * size, v * size, z * size); return [at[0] + p[0], at[1] + p[1], at[2] + p[2], n[0] / l, n[1] / l, n[2] / l, 0, 1, 0, (cell + 0.5 + u * 0.49) / 8, (v + 1) / 2, 1, ...col, 0]; }); };
  for (let i = 0; i < N; i++) { const [p, q] = row(i), [r, s] = row(i + 1); out.push(...p, ...r, ...q, ...q, ...r, ...s); }
}
const shapes = (c: Bits) => c.bits.map((s) => CELLS.indexOf(s));
const colour = (c: Bits, cell: number, i: number): V3 => (cell >= 6 ? [1, 1, 1] : hex(c.tints[Math.floor(rnd(i * 3 + 5) * c.tints.length)]));

/** A few that slipped out: caught under the flap's edge, so the envelope looks full before it's opened. */
export async function peeking(c: Bits, b: Board) {
  const tex = await atlas(c), kinds = shapes(c);
  return () => {
    const x = b.open(); if (!x) return;
    const mesh: number[] = [];
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1, t = 0.06 + 0.8 * rnd(i + 2) ** 1.1, y = 118 - t * 108, ex = 150 + side * (150 * (1 - y / 121)), out = 2.5 + rnd(i + 70) * 6.5, cell = kinds[i % kinds.length];
      bit(mesh, [ex + side * out * 0.55, y + out * 0.85, 0.4 + (i % 5) * 0.5], cell >= 6 ? 8.6 : 4.4 + rnd(i + 8) * 1.4, cell, [(rnd(i + 4) - 0.5) * 0.9, (rnd(i + 5) - 0.5) * 0.9, rnd(i + 6) * 6.3], colour(c, cell, i), 0.22);
    }
    draw(x, BOX, [{ mesh, mat: { kind: "paper", front: tex }, shadow: 0.85 }]);
  };
}

/** They burst out as the flap lifts and come down in front of the letter. `c2`: a canvas over the whole stage. */
export async function burst(c: Bits, sheet: HTMLCanvasElement) {
  const tex = await atlas(c), kinds = shapes(c), N = 170;
  const lot = Array.from({ length: N }, (_, i) => { const a = -Math.PI / 2 + (rnd(i + 1) - 0.5) * 2.0, v = 260 + 420 * rnd(i + 11) ** 0.8; return { born: rnd(i + 21) * 0.34, x: 150 + (rnd(i + 31) - 0.5) * 170, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 30 + rnd(i + 41) * 190, s: (rnd(i + 51) ** 2 * 5 + 4.2), cell: kinds[Math.floor(rnd(i + 61) * kinds.length)], w: 4 + rnd(i + 71) * 8, w2: 3 + rnd(i + 81) * 6, f: rnd(i + 91) * 6.3, fall: 62 + rnd(i + 95) * 70, i }; });
  /** `t` in seconds from the flap giving way; `env` is where the envelope lies on the stage, in pixels. */
  return (t: number, env: { x: number; y: number; w: number }) => {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(sheet.clientWidth * dpr), H = Math.round(sheet.clientHeight * dpr), x = x2(sheet);
    if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; } x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    const k = env.w / 300, box = { x: -env.x / k, y: -env.y / k, w: sheet.clientWidth / k, h: sheet.clientHeight / k }, mesh: number[] = []; let live = false;
    for (const b of lot) {
      const q = t - b.born; if (q < 0) { live = true; continue; }
      // thrown hard, stopped by the air, then it only falls and sways
      const drag = 3.1, e = (1 - Math.exp(-drag * q)) / drag, at: V3 = [b.x + b.vx * e + Math.sin(q * 2.4 + b.f) * 9 * clamp(q), 60 + b.vy * e + b.fall * Math.max(0, q - 0.25) * clamp(q * 1.4) , lerp(4, b.z, clamp(q * 2))];
      if (at[1] > box.y + box.h + 20) continue; live = true;
      bit(mesh, at, b.cell >= 6 ? b.s * 2 : b.s * clamp(q * 14, 0.2, 1), b.cell, [b.f + q * b.w, b.f * 2 + q * b.w2, b.f + q * 1.4], colour(c, b.cell, b.i));
    }
    if (mesh.length / STRIDE) draw(x, box, [{ mesh, mat: { kind: "paper", front: tex }, shadow: 0.35 }]);
    return live;
  };
}
/** With motion off they are simply there, come to rest on the letter's lower corners. */
export async function resting(c: Bits, sheet: HTMLCanvasElement) {
  const tex = await atlas(c), kinds = shapes(c), dpr = Math.min(2, devicePixelRatio || 1), W = (sheet.width = Math.round(sheet.clientWidth * dpr)), H = (sheet.height = Math.round(sheet.clientHeight * dpr)), x = x2(sheet), w = sheet.clientWidth, h = sheet.clientHeight, mesh: number[] = [];
  x.clearRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, r = rnd(i + 3) ** 1.6, cell = kinds[i % kinds.length]; bit(mesh, [w / 2 + s * (w / 2) * (1 - r * 0.7), h - 8 - 90 * rnd(i + 9) ** 2 * (1 - r), 1 + (i % 6)], cell >= 6 ? 14 : 7, cell, [(rnd(i) - 0.5) * 0.9, (rnd(i + 5) - 0.5) * 0.9, rnd(i + 6) * 6.3], colour(c, cell, i), 0.2); }
  draw(x, { x: 0, y: 0, w, h }, [{ mesh, mat: { kind: "paper", front: tex }, shadow: 0.8 }]);
}
