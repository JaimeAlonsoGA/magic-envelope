/**
 * One small engine for every material: a picture becomes a height map, the height map becomes normals, and the
 * normals are lit. Wax, metal, holographic film and vinyl are the same lines with another ramp. It is arithmetic
 * on plain arrays, no canvas and no WebGL, so the editor (raster.client.ts) and the server (picture.server.ts)
 * draw the same closure: each only has to bring the flat artwork, placed as `plan` says.
 */
import type { SealShape } from "../craft";
import { SEAL_SVG } from "../seal-icons";
import type { Look } from "./look";

export type Pixels = Uint8ClampedArray;

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The same noise every time: nothing shimmers between two drawings. */
export const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/* ───────────── The flat artwork ───────────── */

/** One thing to draw, centred on (x, y) of an n×n picture. */
export type Item =
  /** A file of public/closure, on a square of `size`. */
  | { what: "emoji"; file: string; size: number }
  /** Our own shapes, on their viewBox. */
  | { what: "svg"; svg: string; size: number; x: number; y: number }
  /** Letters, as large as fits: measured by their ink, not by the font's box. */
  | { what: "text"; text: string; font: "fredoka" | "playfair"; color: string; w: number; h: number; x: number; y: number }
  /** A cut-out keeps its silhouette at `size`; any other photo is cropped to a circle of radius `r`. */
  | { what: "photo"; src: string; size: number; r: number };

export const FACES = { fredoka: { family: "Fredoka", weight: 600 }, playfair: { family: "Playfair Display", weight: 400 } } as const;

const svg = (view: string, body: string, color: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="512" height="512" fill="${color}">${body}</svg>`;
const pressed = (look: Look) => look.finish === "metal" || look.finish === "wax";

/** What to draw and where. Pressed materials take a solid silhouette, what a real die would press. */
export function plan(look: Look, n: number): Item[] {
  const u = n / 360, c = n / 2, die = pressed(look), color = die ? "#000" : look.tint, { art } = look;
  const box = (die ? (art.type === "image" ? 168 : art.type === "text" || art.type === "couple" ? 156 : 142) : art.type === "emoji" ? 240 : 214) * u;
  const font = die ? "playfair" : "fredoka";
  switch (art.type) {
    case "blank": return [];
    case "emoji": return [{ what: "emoji", file: `${art.emoji}.${die ? "svg" : "webp"}`, size: die ? box * 1.08 : box }];
    case "mark": return [{ what: "svg", svg: svg("0 0 24 24", SEAL_SVG[art.icon], color), size: box, x: c, y: c }];
    case "text": return [{ what: "text", text: art.text, font, color, w: box * (die ? 1 : 1.12), h: box * 0.8, x: c, y: c }];
    case "couple": return [
      { what: "text", text: art.a, font, color, w: box * 0.36, h: box * 0.5, x: c - box * 0.34, y: c },
      { what: "svg", svg: svg("0 0 24 24", SEAL_SVG.heart, color), size: box * 0.3, x: c, y: c },
      { what: "text", text: art.b, font, color, w: box * 0.36, h: box * 0.5, x: c + box * 0.34, y: c },
    ];
    case "image": return [{ what: "photo", src: art.src, size: box * 1.15, r: box * 0.58 }];
    case "drawing": {
      const pts = art.strokes.flat();
      if (!pts.length) return [];
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const k = Math.min(2.2, 0.9 / Math.max(0.2, x1 - x0, y1 - y0)) * box, [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const at = ([a, b]: readonly [number, number]) => `${(c + (a - mx) * k).toFixed(1)} ${(c + (b - my) * k).toFixed(1)}`;
      const d = art.strokes.map((s) => `M${s.map(at).join("L")}${s.length < 2 ? "h.1" : ""}`).join("");
      return [{ what: "svg", svg: svg(`0 0 ${n} ${n}`, `<path d="${d}" fill="none" stroke="${color}" stroke-width="${(0.075 * k).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`, color), size: n, x: c, y: c }];
    }
  }
}

/** How far the edge of the wax or the metal is, at each angle: exact, so no canvas is needed to fill it. */
function edgeAt(look: Look): (a: number) => number {
  if (look.finish === "metal") return (a) => 148 + 5.5 * Math.abs((((a / (2 * Math.PI)) * 36) % 1) * 2 - 1) * 2 - 5.5;
  // poured wax: no two sides alike
  if (!look.shape) return (a) => 143 + 5 * Math.sin(3 * a + 0.7) + 4 * Math.sin(5 * a + 2.1) + 2 * Math.sin(9 * a + 4) + 9 * Math.exp(-(((a - 2.2) / 0.22) ** 2)) + 7 * Math.exp(-(((a - 5.6) / 0.16) ** 2));
  // the four shapes of the first seals (craft.ts sealOutline)
  const outline: Record<SealShape, (a: number) => number> = {
    scallop: (a) => 146 * (1 + 0.045 * Math.cos(14 * a)),
    round: () => 146,
    flower: (a) => { const w = Math.cos(8 * a); return 146 * (1 + 0.09 * Math.sign(w) * Math.abs(w) ** 0.6); },
    octagon: (a) => { const s = Math.PI / 4, f = a - Math.round(a / s) * s; return Math.min(146 * Math.cos(s / 2) / Math.cos(f), 143 - 14 * Math.max(0, Math.abs(f) - 0.3) ** 2); },
  };
  return outline[look.shape];
}

/* ───────────── The relief ───────────── */

/** Distance to the nearest pixel outside the mask (Felzenszwalb & Huttenlocher, exact, linear time). */
function distance(inside: (i: number) => boolean, n: number) {
  const INF = 1e9, f = new Float32Array(n * n);
  for (let i = 0; i < f.length; i++) f[i] = inside(i) ? INF : 0;
  const v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  const pass = (at: number, step: number) => {
    for (let q = 0; q < n; q++) g[q] = f[at + q * step];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k] && k > 0) { k--; s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      v[++k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; f[at + q * step] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let x = 0; x < n; x++) pass(x, n);
  for (let y = 0; y < n; y++) pass(y * n, 1);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
  return f;
}

/** Three box blurs ≈ a Gaussian. */
function blur(src: Float32Array, n: number, r: number) {
  r = Math.max(1, Math.round(r));
  let a: Float32Array = src, b: Float32Array = new Float32Array(src.length);
  const w = 2 * r + 1;
  for (let k = 0; k < 3; k++) for (const [line, step] of [[n, 1], [1, n]]) {
    for (let l = 0; l < n; l++) {
      const o = l * line;
      let s = 0;
      for (let q = -r; q <= r; q++) s += a[o + clamp(q, 0, n - 1) * step];
      for (let q = 0; q < n; q++) {
        b[o + q * step] = s / w;
        s += a[o + Math.min(n - 1, q + r + 1) * step] - a[o + Math.max(0, q - r) * step];
      }
    }
    const t = a === src ? new Float32Array(src.length) : a; a = b; b = t;
  }
  return a;
}

export type Surface = {
  n: number; finish: Look["finish"]; tint: [number, number, number];
  nx: Float32Array; ny: Float32Array; shut: Float32Array; alpha: Float32Array; rgb: Pixels; art: Float32Array; cell: Float32Array | null;
};

/** `px`: the flat artwork (`plan`), RGBA, n×n. */
export function surface(look: Look, px: Pixels, n: number): Surface {
  const u = n / 360, { finish } = look, photo = look.art.type === "image";
  const art = new Float32Array(n * n), out = new Float32Array(n * n), h = new Float32Array(n * n);
  for (let i = 0; i < art.length; i++) art[i] = px[i * 4 + 3] / 255;
  const deep = distance((i) => art[i] > 0.5, n);
  const cx = n / 2;
  let cell: Float32Array | null = null;

  if (!pressed(look)) {
    // die cut: the outline follows the picture at a distance, and small gaps close up
    const far = distance((i) => art[i] <= 0.5, n), raw = new Float32Array(n * n);
    for (let i = 0; i < raw.length; i++) raw[i] = far[i] < 20 * u ? 1 : 0;
    // a closed drawing is one sticker: whatever the outside can't reach is paper too
    const seen = new Uint8Array(n * n), stack = [0];
    while (stack.length) { const i = stack.pop()!; if (seen[i] || raw[i]) continue; seen[i] = 1; const q = i % n; if (q) stack.push(i - 1); if (q < n - 1) stack.push(i + 1); if (i >= n) stack.push(i - n); if (i < n * (n - 1)) stack.push(i + n); }
    for (let i = 0; i < raw.length; i++) raw[i] = seen[i] ? 0 : 1;
    const soft = blur(raw, n, 5 * u);
    for (let i = 0; i < out.length; i++) out[i] = smooth(0.42, 0.58, soft[i]);
    const edge = distance((i) => soft[i] > 0.5, n);
    for (let i = 0; i < h.length; i++) h[i] = (Math.sqrt(1 - (1 - clamp(edge[i] / (9 * u))) ** 2) * 3.4 + smooth(0, 6, deep[i] / u) * (finish === "holo" ? 2.6 : 1.2)) * u;
    if (finish === "holo") {
      // "broken glass" film: each facet catches the light at its own angle
      cell = new Float32Array(n * n);
      const g = 9, s = n / g;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let best = 1e9, id = 0;
        const gx = Math.floor(x / s), gy = Math.floor(y / s);
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
          const a = (gy + j + 2) * 31 + gx + k + 2, dx = (gx + k + rnd(a)) * s - x, dy = (gy + j + rnd(a + 999)) * s - y, d = dx * dx + dy * dy;
          if (d < best) { best = d; id = a; }
        }
        cell[y * n + x] = rnd(id + 77);
      }
    }
  } else {
    const rim = edgeAt(look);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cx, a = Math.atan2(dy, dx);
      out[y * n + x] = clamp(rim(a < 0 ? a + 2 * Math.PI : a) * u - Math.hypot(dx, dy) + 0.5);
    }
    const edge = distance((i) => out[i] > 0.5, n);
    let lum: Float32Array | null = null;
    if (photo) {
      // a face on a coin: light parts stand out
      lum = new Float32Array(n * n);
      for (let i = 0; i < lum.length; i++) lum[i] = art[i] > 0.5 ? (px[i * 4] * 0.35 + px[i * 4 + 1] * 0.5 + px[i * 4 + 2] * 0.15) / 255 : 0.3;
      lum = blur(lum, n, 1.4 * u);
    }
    for (let y = 0; y < n; y++) for (let x2 = 0; x2 < n; x2++) {
      const i = y * n + x2, r = Math.hypot(x2 - cx, y - cx) / u;
      const raised = lum ? lum[i] * 15 * smooth(102, 92, r) : 6.5 * Math.sqrt(1 - (1 - clamp(deep[i] / (7 * u))) ** 2);
      if (finish === "wax") {
        const bank = 17 * Math.sqrt(1 - (1 - clamp(edge[i] / (24 * u))) ** 2);
        h[i] = bank - 8 * smooth(112, 105, r) + 3 * Math.exp(-(((r - 117) / 7) ** 2)) + 1.8 * Math.exp(-(((r - 97) / 1.7) ** 2)) + raised
          + 0.8 * Math.sin(x2 / u / 17 + 1) * Math.sin(y / u / 21) * smooth(108, 118, r);
      } else {
        const a = Math.atan2(y - cx, x2 - cx);
        h[i] = 3 * clamp(edge[i] / (3 * u)) + 2.4 * smooth(-0.2, 0.6, Math.cos(a * 60)) * smooth(124, 127, r) * smooth(143, 139, r)
          + 4 * Math.exp(-(((r - 119) / 3) ** 2)) + 2 * Math.exp(-(((r - 108) / 1.6) ** 2)) + raised * 0.9;
      }
      h[i] *= u;
    }
  }

  const H = blur(h, n, finish === "wax" ? 1.2 * u : 0.8 * u), low = blur(h, n, 7 * u);
  const nx = new Float32Array(n * n), ny = new Float32Array(n * n), shut = new Float32Array(n * n);
  const k = finish === "wax" ? 0.62 : finish === "metal" ? 0.75 : 0.5;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    const i = y * n + x;
    const a = -(H[i + 1] - H[i - 1]) * k, b = -(H[i + n] - H[i - n]) * k, l = 1 / Math.hypot(a, b, 1);
    nx[i] = a * l; ny[i] = b * l;
    shut[i] = clamp(((low[i] - H[i]) / u) * 0.11, -0.12, 0.5); // corners the light can't reach
  }
  return { n, finish, tint: rgbOf(look.tint), nx, ny, shut, alpha: out, rgb: px, art, cell };
}

const rainbow = (t: number): [number, number, number] => [0, 2.1, 4.2].map((o) => 158 + 97 * Math.cos(6.2832 * t - o)) as [number, number, number];

/** Lights a surface from (lx, ly), each -1..1. About 5 ms at 360 px. */
export function light(s: Surface, lx = -0.45, ly = -0.6): Pixels {
  ly = Math.min(ly, -0.6); // the lamp stays off to one side: straight above, flat wax turns into a mirror
  const { n, finish, tint: [tr, tg, tb], rgb, art, alpha, cell } = s;
  const d = new Uint8ClampedArray(n * n * 4);
  const L = 1 / Math.hypot(lx, ly, 1.05), Lx = lx * L, Ly = ly * L, Lz = 1.05 * L;
  const hl = 1 / Math.hypot(Lx, Ly, Lz + 1), Hx = Lx * hl, Hy = Ly * hl, Hz = (Lz + 1) * hl;
  const dark = tr * 0.3 + tg * 0.59 + tb * 0.11 < 45 ? 34 : 0; // black wax still needs a shape
  for (let i = 0, j = 0; i < alpha.length; i++, j += 4) {
    if (alpha[i] < 0.004) continue;
    const a = s.nx[i], b = s.ny[i], z = Math.sqrt(Math.max(0, 1 - a * a - b * b));
    const dif = Math.max(0, a * Lx + b * Ly + z * Lz), sp = Math.max(0, a * Hx + b * Hy + z * Hz);
    const px = (i % n) / n, py = Math.floor(i / n) / n;
    let r: number, g: number, bl: number;
    if (finish === "wax") {
      const f = (0.3 + 0.86 * dif) * (1 - s.shut[i] * 1.3), q = sp ** 46 * 165 + sp ** 9 * 26 - 12, w = 14 * (1 - dif);
      r = (tr + dark) * f + q + w * (tr / 255) * 2; g = (tg + dark) * f + q; bl = (tb + dark) * f + q;
    } else if (finish === "metal") {
      // a room reflected in metal: bands by where the surface looks
      const e = 0.5 + 0.5 * Math.sin((a * 1.5 + b * 2.3) * 2.1 + (px * 0.9 + py * 1.3) * 2.2 + (lx + ly) * 1.6 + 2.6);
      const low = art[i] < 0.5 && Math.hypot(px - 0.5, py - 0.5) < 0.295 ? 0.2 : -0.08;
      const v = clamp(e * 0.62 + dif * 0.36 - low - s.shut[i] * 0.9 + (rnd(i % 9973) - 0.5) * 0.03);
      const m = v < 0.5 ? 0.34 + v * 1.32 : 1, up = v < 0.5 ? 0 : (v - 0.5) * 1.15, q = sp ** 60 * 120;
      r = tr * m + (255 - tr) * up + q; g = tg * m + (250 - tg) * up + q; bl = tb * m * (v < 0.5 ? 0.88 : 1) + (225 - tb) * up * 0.8 + q;
    } else {
      const A = art[i], ci = cell ? cell[i] : 0;
      let R = 252, G = 251, B = 248;
      if (cell) {
        const [p, q, w] = rainbow(px * 0.9 + py * 0.7 + ci * 0.45 + a * 0.6 + (lx - ly) * 0.55);
        const glint = 0.72 + 0.4 * Math.abs(Math.sin(ci * 9 + lx * 3.2 + ly * 2.4));
        R = (p * 0.62 + 92) * glint; G = (q * 0.62 + 92) * glint; B = (w * 0.62 + 96) * glint;
      }
      if (A > 0) {
        const pr = rgb[j], pg = rgb[j + 1], pb = rgb[j + 2];
        const t = cell ? 0.14 : 0;
        R = R * (1 - A) + (pr * (1 - t) + R * t) * A; G = G * (1 - A) + (pg * (1 - t) + G * t) * A; B = B * (1 - A) + (pb * (1 - t) + B * t) * A;
      }
      const f = 0.5 + 0.58 * dif / Lz * Lz + 0.06, sheen = Math.max(0, 1 - Math.abs(px + py * 0.55 - 0.62 - lx * 0.5) * 7) * 26, q = sp ** 70 * 70 * (1 - z) * 6 + sheen * (0.5 + 0.5 * sp);
      r = R * f + q; g = G * f + q; bl = B * f + q;
    }
    d[j] = r; d[j + 1] = g; d[j + 2] = bl; d[j + 3] = alpha[i] * 255;
  }
  return d;
}
