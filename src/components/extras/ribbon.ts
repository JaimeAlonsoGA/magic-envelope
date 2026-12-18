/**
 * The ribbon: a band round the envelope tied in a bow, lit as cloth (satin, velvet, ribbed, holographic) or made of
 * twine. Pulled by an end, the bow unties and each half slips away round the envelope's edge. The letter's title and
 * date are hot-stamped along it.
 */
import { shade, luminance } from "@/lib/color";
import type { Cloth } from "@/lib/closure/model";
import type { Motion } from "../closure/motion";
import { draw, type Item, type Mat } from "./gl";
import { BOX, cv, font, once, x2, type Board } from "./kit";
import { add, clamp, cord, ease, lerp, mix, part, ribbon, rnd, unit, type Station, type V3 } from "./mesh";

const K: V3 = [150, 105, 3];
const PRINT = 196; // how much ribbon one printed length covers

/** The plain cloth. */
async function cloth(kind: string, color: string) {
  return once(`cloth:${kind}:${color}`, async () => {
    const t = cv(1960, 170), x = x2(t), W = t.width, H = t.height;
    x.fillStyle = color; x.fillRect(0, 0, W, H);
    if (kind === "ribbed") { x.fillStyle = shade(color, -0.62); for (const y of [0.1, 0.8]) x.fillRect(0, H * y, W, H * 0.1); x.fillStyle = shade(color, 0.75); for (const y of [0.2, 0.77]) x.fillRect(0, H * y, W, H * 0.03); }
    return t;
  });
}
/** What is stamped on it along the band, in metal: the letter's own title and date. */
async function stamped(word: string) {
  return once(`stamped:${word}`, async () => {
    const t = cv(1960, 170), x = x2(t), f = await font("playfair", 500, word);
    x.fillStyle = "#000"; x.fillRect(0, 0, t.width, t.height);
    x.fillStyle = "#f00"; x.textAlign = "center"; x.textBaseline = "middle";
    // once on each side of the bow, in the middle of what can be seen of it
    let s = 100; x.letterSpacing = "8px"; x.font = `500 ${s}px ${f}`;
    const w = x.measureText(word).width; if (w > 960) { s *= 960 / w; x.letterSpacing = `${Math.max(2, (8 * 960) / w)}px`; x.font = `500 ${s}px ${f}`; }
    for (const a of [0, 1960]) x.fillText(word, a, 90);
    return t;
  });
}
const strands = (color: string) => once(`twine:${color}`, () => {
  // four threads side by side: two dyed, two raw
  const t = cv(128, 32), x = x2(t), im = x.createImageData(128, 32), rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = rgb(color), B = rgb("#fbf4e4");
  for (let y = 0; y < 32; y++) for (let a = 0; a < 128; a++) { const s = Math.floor((a / 128) * 4 + y / 32) % 4, c = s === 0 || s === 2 ? B : A; im.data.set([...c, 255], (y * 128 + a) * 4); }
  x.putImageData(im, 0, 0);
  return t;
});

type Shape = { loopR: number; loopL: number; tail: number; knot: number; q: number };
const shape = (p: number): Shape => ({ loopR: 1 - part(p, 0, 0.44), loopL: 1 - part(p, 0.1, 0.5), tail: part(p, 0, 0.5), knot: 1 - part(p, 0.42, 0.56), q: part(p, 0.5, 1) });

/** One loop of the bow, seen a little from above: a ring of ribbon leaning back, pinched where the knot holds it. */
function loop(side: 1 | -1, k: number, half: number, lean: number, big = 1, rise = -0.36): Station[] {
  const L = 60 * k * big, H = 45 * Math.sqrt(k) * k ** 0.3 * big, out: V3 = unit([side, rise, 0]), v: V3 = [-out[1] * side, out[0] * side, 0]; // v points down
  const e: V3 = [v[0] * Math.cos(lean), v[1] * Math.cos(lean), Math.sin(lean)], b: V3 = [-v[0] * Math.sin(lean), -v[1] * Math.sin(lean), Math.cos(lean)];
  const n = 46, s: Station[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = Math.sin(Math.PI * t), u = L * r ** 0.82, m = (H / 2) * Math.sin(2 * Math.PI * t) * r ** 0.55;
    const pinch = 1 - clamp(u / (24 * big)), z = 2.5 + (H / 2) * Math.sin(lean) * 0.55 * Math.min(1, r * 1.6);
    const droop = 0.0024 * u * u;
    const at = add(add(add(K, out, u + 2), e, m), [0, droop, z]);
    // across the cloth: along the ring's own depth, turning upright where it enters the knot
    const sign = side; // keeps the outer face towards the eye on both sides
    const across = unit(mix([b[0] * sign * -1, b[1] * sign * -1, b[2] * sign * -1], [0, side, 0], ease(pinch) * 0.75));
    s.push({ at, across, half: half * lerp(1, 0.5, ease(pinch)) * (0.35 + 0.65 * Math.min(1, k * 1.6)), u: 0.5 + (side * t * 100 * k) / PRINT, pleat: 1.0 * ease(pinch), ao: 1 - 0.3 * ease(pinch) ** 1.5 });
  }
  return s;
}

/** Where a tail hangs, and (as it is pulled through the knot) how long it has become. */
function tail(side: 1 | -1, long: number, half: number, wave = 0): Station[] {
  const n = 34, len = (side > 0 ? 47 : 42) * (1 + long * (side > 0 ? 1.1 : 0.8)), s: Station[] = [];
  let at: V3 = [K[0] + side * 2, K[1] + 3, 3], a = side > 0 ? 0.92 : 2.16;
  for (let i = 0; i <= n; i++) {
    const t = i / n, l = t * len;
    const bend = side * (0.034 * Math.sin(l * 0.11 + 0.5) - 0.006) + wave * 0.05 * Math.sin(l * 0.14 + side);
    a -= bend * (len / n) * 0.9;
    const d: V3 = [Math.cos(a), Math.sin(a), 0];
    const roll = 0.62 * Math.sin(l * 0.13 + (side > 0 ? 0.4 : 2.2)) * Math.min(1, t * 3);
    const flat: V3 = [-d[1], d[0], 0], z = 2.2 + 3.2 * Math.sin(l * 0.1 + 0.6) ** 2;
    const across: V3 = [flat[0] * Math.cos(roll), flat[1] * Math.cos(roll), Math.sin(roll)];
    s.push({ at: [at[0], at[1], z], across, half: half * lerp(0.5, 1, ease(l / 20)), u: 0.5 + side * (l + 20) / PRINT, pleat: 0.9 * (1 - ease(l / 18)), ao: lerp(0.62, 1, ease(l / 13)), cut: i > n - 8 ? half * 0.85 * ease((i - n + 8) / 8) : 0 });
    at = add(at, d, len / n);
  }
  return s;
}

/** Half of the ribbon, from the envelope's edge to the knot. */
function band(side: 1 | -1, half: number, loose = 0): Station[] {
  const n = 30, s: Station[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, d = (1 - t) * 151.5, pinch = ease(1 - d / 24), roll = ease(1 - (151.5 - d) / 5);
    s.push({ at: [K[0] + side * d, K[1] + 1.2 * Math.sin(t * 3.1) * (1 - loose), 0.7 + 2.6 * pinch - roll * 2.6], across: [0, -side, 0], half: half * lerp(1, 0.6, pinch * (1 - loose)), u: 0.5 + (side * d) / PRINT, pleat: 0.8 * pinch * (1 - loose), ao: (1 - 0.42 * pinch ** 2 * (1 - loose)) * (1 - 0.35 * roll) });
  }
  return s;
}

function knot(k: number, half: number): Station[] {
  const n = 16, s: Station[] = [], r = half * 0.92 * (1 + (1 - k) * 0.5);
  for (let i = 0; i <= n; i++) {
    const a = lerp(-1.45, 1.45, i / n);
    s.push({ at: [K[0], K[1] + 0.6 + r * Math.sin(a), 5.5 + 6.5 * Math.cos(a)], across: [-1, -0.06, 0], half: half * 0.8 * (0.86 + 0.2 * Math.cos(a)) * (0.8 + 0.2 * k), u: 0.1 + i * 0.004, pleat: 0.42, ao: 0.72 + 0.28 * Math.cos(a) });
  }
  return s;
}

/** Untied, each half slides along its own path and away round the envelope's edge. */
function leaving(side: 1 | -1, q: number, half: number): Station[] {
  const path = [...band(side, half, 1).map((s) => ({ ...s })), ...tail(side, 1, half, q * 2).map((s) => ({ ...s, pleat: 0, half: half, cut: 0 })).slice(2)];
  const far = [0]; for (let i = 1; i < path.length; i++) far.push(far[i - 1] + Math.hypot(path[i].at[0] - path[i - 1].at[0], path[i].at[1] - path[i - 1].at[1]));
  const all = far[far.length - 1], end = all * (1 - q);
  const out: Station[] = [];
  const m = 60;
  for (let i = 0; i <= m; i++) {
    const l = (i / m) * end; let j = 1; while (j < far.length - 1 && far[j] < l) j++;
    const t = clamp((l - far[j - 1]) / Math.max(0.001, far[j] - far[j - 1])), a = path[j - 1], b = path[j], lift = q * 9 * Math.sin((l / all) * 9 - q * 7) ** 2 * ease(l / 30);
    out.push({ at: add(mix(a.at, b.at, t), [0, Math.sin((l / all) * 8 + q * 6) * 7 * q * ease(l / 40), lift]), across: unit(mix(a.across, b.across, t)), half: half * Math.min(1, 0.55 + q * 2 + Math.abs(l - 150) / 60), u: lerp(a.u, b.u, t) + (side * q * all) / PRINT, ao: lerp(a.ao ?? 1, b.ao ?? 1, t), pleat: 0, cut: i > m - 10 ? half * 0.85 * ease((i - m + 10) / 10) : 0 });
  }
  return out;
}

export async function bow(o: { cloth: Cloth; color: string; text: string }, top: Board): Promise<Motion> {
  const kind = o.cloth, color = o.color;
  const twine = kind === "twine";
  const front = twine ? await strands(color) : await cloth(kind, kind === "holo" ? shade(color, 0.2) : color);
  const print = !twine && kind !== "velvet" && kind !== "ribbed" && o.text.trim() ? await stamped(o.text.trim()) : undefined;
  const light = luminance(color) > 0.35;
  const mat = (glint: number, foil: boolean): Mat => ({ kind: (twine ? "twine" : kind) as Mat["kind"], front, repeat: true, glint, ...(foil && print ? { foil: print, foilTint: light ? "#a8752a" : "#f0cf86" } : {}) });
  const half = kind === "ribbed" ? 9.4 : 9.8;
  const build = twine ? (p: number) => twineBow(p) : (p: number) => {
    const s = shape(p), flat: number[] = [], bow: number[] = [], lean = 0.78;
    if (s.q <= 0) {
      for (const side of [1, -1] as const) {
        ribbon(band(side, half), 10, flat, side > 0);
        ribbon(tail(side, s.tail, half * 0.92), 10, bow);
        const k = side > 0 ? s.loopR : s.loopL;
        if (k > 0.04) ribbon(loop(side, k, half * 1.02, lean, side > 0 ? 1 : 0.96), 14, bow);
      }
      if (s.knot > 0.02) ribbon(knot(s.knot, half * (0.6 + 0.4 * s.knot)), 12, bow);
    } else if (s.q < 1) for (const side of [1, -1] as const) ribbon(leaving(side, s.q, half), 10, bow, side > 0);
    return { flat, bow };
  };
  const show = (p: number, glint = 0) => {
    const x = top.open();
    if (!x || p >= 1) return;
    const { flat, bow } = build(p);
    x.save(); x.beginPath(); x.rect(-0.4, -ROOM_CLIP, 300.8, 200 + 2 * ROOM_CLIP); x.clip();
    const items: Item[] = [];
    if (flat.length) draw(x, BOX, [{ mesh: flat, mat: mat(glint, true), shadow: 0.8 }]);
    if (bow.length) items.push({ mesh: bow, mat: mat(glint, p > 0.5), shadow: 1 });
    if (items.length) draw(x, BOX, items);
    x.restore();
  };
  show(0);
  return { ms: 1050, rest: 0.07, lead: 0.8, pull: [70, 46], show };
}
const ROOM_CLIP = 90;

/* ───────────── Twine: the same bow from a cord that goes round twice ───────────── */

function twineBow(p: number) {
  const s = shape(p), flat: number[] = [], bow: number[] = [], R = 1.85, U = 1 / 13;
  const line = (f: (t: number) => V3, n: number, len: number, into: number[], ao: (t: number) => number = () => 1, u0 = 0) => {
    const raw = Array.from({ length: n + 1 }, (_, i) => f(i / n));
    let u = u0; cord(raw.map((at, i) => { if (i) u += Math.hypot(...([0, 1, 2].map((k) => at[k] - raw[i - 1][k]) as V3)) * U; return { at, u, r: R, ao: ao(i / n) }; }), into);
  };
  const k0: V3 = K;
  if (s.q <= 0) {
    for (const side of [1, -1] as const) {
      for (const [dy, w] of [[-2.2, 0.5], [2.2, 1.3]] as const)
        line((t) => { const d = (1 - t) * 151; return [150 + side * d, 105 + dy * (0.35 + 0.65 * ease(d / 22)) + 0.9 * Math.sin(d * 0.05 + w) * ease(d / 40), 1.4 + 1.6 * (1 - ease(d / 16)) - 2.4 * ease((d - 147) / 4)]; }, 50, 151, flat, (t) => 0.62 + 0.38 * ease((1 - t) * 151 / 12));
      const k = side > 0 ? s.loopR : s.loopL, big = side > 0 ? 1 : 0.93;
      if (k > 0.03) for (const inner of [0, 1]) if (!inner || k > 0.3) {
        const L = (58 - inner * 13) * k * big, H = (46 - inner * 15) * k ** 0.8 * big, up = -0.5 + inner * 0.3;
        line((t) => {
          const r = Math.sin(Math.PI * t), u = L * r ** 0.9, m = (H / 2) * Math.sin(2 * Math.PI * t) * r ** 0.4, c = Math.cos(up), z = Math.sin(up);
          return [150 + side * (2 + u * c - m * z), 105 + u * z + m * c + 0.0035 * u * u, 4 + 4 * r + (t < 0.5 ? 1.6 : 0) - inner * 2];
        }, 54, 100, bow, (t) => 0.6 + 0.4 * ease(Math.sin(Math.PI * t) * 2.4), inner * 0.37);
      }
      const len = (side > 0 ? 44 : 38) * (1 + s.tail * 1.1);
      line((t) => { const l = t * len; return [150 + side * (2 + 19 * t + 9 * Math.sin(t * 2.7) + (side > 0 ? 3 : -2) * Math.sin(t * 6)), 107 + l * 0.86 - 5 * Math.sin(t * 5 + (side > 0 ? 0 : 1)), 3.4 + 2.2 * Math.sin(t * 5)]; }, 40, len, bow, (t) => 0.65 + 0.35 * ease(t * 4));
      // frayed end
      const e: V3 = [150 + side * (21 + 9 * Math.sin(2.7) + (side > 0 ? 3 : -2) * Math.sin(6)), 107 + len * 0.86 - 5 * Math.sin(5 + (side > 0 ? 0 : 1)), 3.4 + 2.2 * Math.sin(5)];
      for (let i = 0; i < 7; i++) { const a = 1.2 - side * 0.1 + (i - 3) * 0.2, l = 5 + 3 * rnd(i + 4); cord([0, 0.5, 1].map((t) => ({ at: [e[0] + side * Math.cos(a) * l * t, e[1] + Math.sin(a) * l * t - 0.5, e[2] - t * 1.5] as V3, u: i * 0.25 + t * 0.06, r: 0.42 * (1 - t * 0.6) })), bow, 5); }
    }
    if (s.knot > 0.02) for (const [o, tilt] of [[-2.3, 0.22], [0.2, 0.1], [2.7, 0.24]] as const)
      line((t) => { const a = lerp(-1.5, 1.5, t), r = 5.6 + (1 - s.knot) * 3; return [150 + o + tilt * 8 * Math.sin(a), k0[1] + 0.5 + r * Math.sin(a), 4.5 + 5.5 * Math.cos(a)]; }, 18, 14, bow, (t) => 0.7 + 0.3 * Math.sin(Math.PI * t), o);
  } else if (s.q < 1) for (const side of [1, -1] as const) for (const j of [0, 1]) {
    const all = 151 + (j ? 70 : 34), end = all * (1 - s.q);
    if (end > 2) line((t) => { const l = t * end, d = 151 - l, w = s.q * ease(l / 40); const e = Math.max(0, l - 149); return [150 + side * (Math.max(2, d) + 0.42 * e), 105 + (j ? 2.2 : -2.2) * Math.min(1, Math.abs(d) / 20) + e * 0.86 + Math.sin(l * 0.07 + s.q * 8 + j) * 12 * w, 1.6 + 6 * w * Math.sin(l * 0.05 + 1) ** 2 - 2.4 * ease((d - 147) / 4)]; }, 70, end, bow, () => 1, j * 0.4);
  }
  return { flat, bow };
}
