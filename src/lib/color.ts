/** Opaque color math. Craft elements (seal, envelope) shade with these — never with translucent overlays. */

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((c) => clamp(c).toString(16).padStart(2, "0")).join("")}`;

/** amount in [-1, 1]: negative mixes toward black, positive toward white. Always returns an opaque hex. */
export function shade(hex: string, amount: number) {
  const [r, g, b] = rgb(hex);
  const t = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  return toHex(r + (t - r) * k, g + (t - g) * k, b + (t - b) * k);
}

/** Relative luminance (0 dark … 1 light). */
export function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two opaque colours (1 … 21). */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/* OKLCH: lightness, colourfulness and hue as the eye sees them, so one recipe looks the same in every colour. */

export type Lch = { l: number; c: number; h: number };

export function toLch(hex: string): Lch {
  const [r, g, b] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
  const q = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
  return { l: 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S, c: Math.hypot(a, q), h: ((Math.atan2(q, a) * 180) / Math.PI + 360) % 360 };
}

/** Back to hex. A colour the screen can't show loses colourfulness, never its lightness or hue. */
export function fromLch({ l, c, h }: Lch): string {
  const at = (h * Math.PI) / 180;
  const a = c * Math.cos(at), b = c * Math.sin(at);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const out = [4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S, -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S];
  if (c > 0.002 && out.some((v) => v < -0.0005 || v > 1.0005)) return fromLch({ l, c: c * 0.92, h });
  const [r, g, bl] = out.map((v) => { const s = Math.max(0, v); return 255 * (s <= 0.0031308 ? 12.92 * s : 1.055 * s ** (1 / 2.4) - 0.055); });
  return toHex(r, g, bl);
}

/** `a` moved towards `b` by `t` (0 … 1), in plain RGB. */
export function mixHex(a: string, b: string, t: number) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
