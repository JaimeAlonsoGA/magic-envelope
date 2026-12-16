/**
 * What lies behind the envelope and the letter, worked out from the invitation's own colours: nobody chooses it
 * and no style has to bring one. It is always a deep, almost black room. Pale paper and pale envelopes stand out
 * in it by themselves. A dark letter or envelope keeps the dark of its own hue (navy behind navy, green behind
 * green) and is parted from it by light: a pool of it behind, and a fine lit edge.
 * It is one picture from the sealed envelope to the open letter, so nothing changes when it opens.
 */
import { contrast, fromLch, luminance, toLch, type Lch } from "./color";
import type { Resolved } from "./styles";

export type Backdrop = {
  /** The flat colour: the browser's bar, and the page where the picture doesn't reach. */
  color: string;
  /** Where the light falls, behind the envelope. */
  glow: string;
  background: string;
  /** Text and controls laid over it. */
  ink: string;
  /** A lit edge, for what is too dark to part from the room by itself. */
  rim: { envelope?: string; letter?: string };
};

const INK = "#f8f4ec";
/** How clearly paper and envelope must part from what is behind them, or else from their own lit edge. */
export const APART = 1.9, EDGE = 3;
/** The envelope's width on screen (EnvelopeOpener): the light is sized by it. */
const W = "min(100vw - 3rem, 32rem, 56svh)";

/** Yellow in the dark turns olive, so it warms towards amber, as a candlelit wall does. */
const warm = (h: number, l: number) => (h > 60 && h < 112 ? 60 + (h - 60) * Math.min(1, 0.25 + Math.max(0, l - 0.3)) : h);
const tint = (from: Lch, l: number, c: number) => fromLch({ l, c: Math.min(c, from.c * 0.8), h: warm(from.h, l) });
const coloured = (x: Lch) => x.c > 0.03;

type Colours = Pick<Resolved, "paper" | "envelope" | "accent" | "wax">;

export function backdrop(s: Colours): Backdrop {
  const [envelope, accent, wax] = [s.envelope, s.accent, s.wax].map(toLch);
  const main = [envelope, accent, wax].find(coloured) ?? { l: 0.5, c: 0.02, h: 70 };
  const second = [accent, wax].find(coloured) ?? main;
  const color = tint(main, 0.2, 0.05), glow = tint(main, 0.29, 0.075);
  if ([color, glow].some((x) => Math.min(contrast(x, s.paper), contrast(x, s.envelope)) < APART)) return lit(s);
  return {
    color, glow, ink: INK, rim: {},
    background: [
      `radial-gradient(75vmax 52vmax at 50% 44%, ${glow} 0%, transparent 70%)`,
      `radial-gradient(60vmax 48vmax at 8% -6%, ${tint(second, 0.24, 0.07)} 0%, transparent 72%)`,
      `radial-gradient(70vmax 50vmax at 96% 108%, ${tint(second, 0.15, 0.05)} 0%, transparent 75%)`,
      color,
    ].join(", "),
  };
}

/** For a dark letter or a dark envelope: the same deep room, with the light on behind them. */
function lit(s: Colours): Backdrop {
  const [paper, envelope, accent, wax] = [s.paper, s.envelope, s.accent, s.wax].map(toLch);
  // the letter's hue if it's the dark one, so a red envelope lies on the green of its card
  const own = (luminance(s.paper) < 0.18 ? [paper, envelope] : [envelope]).find(coloured);
  const { h, c } = own ?? { h: [accent, wax].find(coloured)?.h ?? 70, c: 0.045 }; // black stock takes a breath of its accent
  const at = (l: number, k: number) => fromLch({ l, c: Math.min(k, c * 1.7), h: warm(h, l) });
  const color = at(0.155, 0.035);

  // How bright the light: enough to part from what is dark. Past a soft one the room stops being deep, so there the
  // edge does the rest: an envelope still gets light it can be told from, a letter (its frame, its size) does without.
  const SOFT = 0.46;
  const light = (of: string, enough: number, max: number) => {
    for (let l = 0.24; l <= max + 0.001; l += 0.02) {
      const x = at(l, 0.05 + (l - 0.24) / 4);
      if (contrast(INK, x) >= 4.5 && luminance(x) > luminance(of) && contrast(x, of) >= enough) return x;
    }
  };
  const low = at(0.24, 0.05);
  const glow = contrast(color, s.envelope) < APART
    ? light(s.envelope, APART, SOFT) ?? light(s.envelope, 1.5, 0.54) ?? low
    : contrast(color, s.paper) < APART ? light(s.paper, APART, SOFT) ?? low : low;

  const rim = (of: string) => {
    if (Math.min(contrast(color, of), contrast(glow, of)) >= APART) return undefined;
    const o = toLch(of);
    for (let l = 0.4; l < 0.98; l += 0.02) {
      const x = fromLch({ l, c: Math.min(0.06, (coloured(o) ? o.c : c) * 0.8), h: coloured(o) ? o.h : h });
      if (contrast(x, of) >= EDGE) return x;
    }
    return INK;
  };
  // full behind the envelope, then falling off slowly, with no ring where it ends
  const fade = [[30, 100], [44, 82], [58, 54], [72, 27], [86, 8]].map(([at, k]) => `color-mix(in srgb, ${glow} ${k}%, transparent) ${at}%`).join(", ");
  return {
    color, glow, ink: INK, rim: { envelope: rim(s.envelope), letter: rim(s.paper) },
    background: [
      `radial-gradient(calc(${W} * 1.25) calc(${W} * 1.05) at 50% 50svh, ${fade}, transparent 100%)`,
      `radial-gradient(80vmax 60vmax at 50% 50svh, ${at(0.235, 0.055)} 0%, transparent 75%)`,
      color,
    ].join(", "),
  };
}
