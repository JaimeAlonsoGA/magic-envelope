import { STRIDE } from "./gl";

export type V3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const part = (p: number, a: number, b: number) => ease((p - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export type Point = { at: V3; uv: [number, number]; ao?: number; col?: V3 };

/** A sheet of points, rows along it and columns across: normals and tangents come from the points themselves. */
export function sheet(rows: Point[][], into: number[] = [], normal?: (i: number, j: number) => V3): number[] {
  const n = rows.length, m = rows[0].length;
  const N: V3[][] = [], T: V3[][] = [];
  for (let i = 0; i < n; i++) {
    N.push([]); T.push([]);
    for (let j = 0; j < m; j++) {
      const t = sub(rows[Math.min(n - 1, i + 1)][j].at, rows[Math.max(0, i - 1)][j].at), w = sub(rows[i][Math.min(m - 1, j + 1)].at, rows[i][Math.max(0, j - 1)].at);
      T[i].push(unit(t)); N[i].push(normal ? normal(i, j) : unit(cross(t, w)));
    }
  }
  const push = (i: number, j: number) => {
    const p = rows[i][j], c = p.col ?? [1, 1, 1];
    into.push(...p.at, ...N[i][j], ...T[i][j], ...p.uv, p.ao ?? 1, ...c, 0);
  };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { push(i, j); push(i + 1, j); push(i, j + 1); push(i, j + 1); push(i + 1, j); push(i + 1, j + 1); }
  return into;
}
if (STRIDE !== 16) throw new Error("stride");

/** A place on a line through space: where, which way is across, half its width there, how far along the cloth. */
export type Station = { at: V3; across: V3; half: number; u: number; ao?: number; pleat?: number; cut?: number };

/** A ribbon along the stations. `pleat` gathers it into folds, `cut` (-1…1 → how far the end is cut back) makes a swallowtail. */
export function ribbon(s: Station[], lanes = 10, into: number[] = [], flip = false) {
  return sheet(s.map((a, i) => {
    const t = unit(sub(s[Math.min(s.length - 1, i + 1)].at, s[Math.max(0, i - 1)].at)), n = unit(cross(t, a.across));
    return Array.from({ length: lanes + 1 }, (_, j) => {
      const v = (j / lanes) * 2 - 1, fold = (a.pleat ?? 0) * (Math.cos(v * 8.2 + 0.6) * 0.9 + Math.cos(v * 4.1 + i * 0.05) * 0.5);
      let at = add(add(a.at, a.across, v * a.half), n, fold);
      if (a.cut) at = add(at, t, -a.cut * (1 - Math.abs(v)));
      return { at, uv: [a.u, flip ? (1 - v) / 2 : (v + 1) / 2] as [number, number], ao: (a.ao ?? 1) * (1 - 0.1 * Math.max(0, Math.abs(v) - 0.86) / 0.14) };
    });
  }), into);
}

/** A cord along the points: round, with its thread wound round it. */
export function cord(pts: { at: V3; u: number; r: number; ao?: number }[], into: number[] = [], sides = 8) {
  const rows: Point[][] = [], ns: V3[][] = [];
  pts.forEach((p, i) => {
    const t = unit(sub(pts[Math.min(pts.length - 1, i + 1)].at, pts[Math.max(0, i - 1)].at));
    const a = unit(cross(t, [0.01, 0.02, 1])), b = unit(cross(t, a));
    const row: Point[] = [], nr: V3[] = [];
    for (let j = 0; j <= sides; j++) {
      const q = (j / sides) * Math.PI * 2, n: V3 = add([a[0] * Math.cos(q), a[1] * Math.cos(q), a[2] * Math.cos(q)], b, Math.sin(q));
      row.push({ at: add(p.at, n, p.r), uv: [p.u, j / sides], ao: p.ao }); nr.push(n);
    }
    rows.push(row); ns.push(nr);
  });
  // the far side of a cord is never seen: kept facing away so it takes the back's tone under the front
  return sheet(rows, into, (i, j) => { const n = ns[i][j]; return n[2] < 0.02 ? unit([n[0], n[1], 0.02]) : n; });
}

/**
 * A flat sheet being peeled: everything past the line `a = from` (measured along `dir`) rolls up over a cylinder and
 * then stands back over itself. `place` gives each point where it lies when stuck down.
 */
export function peeled(o: { cx: number; cy: number; w: number; h: number; turn: number; dir: number; line: number; r: number; nx: number; ny: number; lean?: number; z?: number; move?: V3 }, into: number[] = []) {
  const ct = Math.cos(o.turn), st = Math.sin(o.turn), dx = Math.cos(o.dir), dy = Math.sin(o.dir), max = o.lean ?? Math.PI * 0.94, z0 = o.z ?? 0.25, mv = o.move ?? [0, 0, 0];
  const rows: Point[][] = [];
  for (let i = 0; i <= o.nx; i++) {
    const row: Point[] = [];
    for (let j = 0; j <= o.ny; j++) {
      const u = i / o.nx, v = j / o.ny, lx = (u - 0.5) * o.w, ly = (v - 0.5) * o.h;
      let x = o.cx + lx * ct - ly * st, y = o.cy + lx * st + ly * ct, z = z0;
      const a = (x - o.cx) * dx + (y - o.cy) * dy, over = a - o.line;
      if (over > 0) {
        const q = Math.min(max, over / o.r), rest = over - q * o.r;
        const go = o.r * Math.sin(q) + rest * Math.cos(q), up = o.r * (1 - Math.cos(q)) + rest * Math.sin(q);
        x += (go - over) * dx; y += (go - over) * dy; z += up;
      }
      row.push({ at: [x + mv[0], y + mv[1], z + mv[2]], uv: [u, v] });
    }
    rows.push(row);
  }
  return sheet(rows, into);
}
