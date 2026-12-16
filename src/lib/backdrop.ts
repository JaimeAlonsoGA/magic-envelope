/**
 * What lies behind the envelope and the letter, worked out from the invitation's own colours: nobody chooses it
 * and no style has to bring one. Pale paper gets a deep, almost black room in the envelope's hue; a dark letter
 * gets a dusk in its accent, just light enough to see its edges against (gold behind navy, green behind black).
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
};

const LIGHT = "#f8f4ec", DARK = "#15120f";
/** How clearly paper and envelope must part from what is behind them. */
const APART = 1.9;

/** Yellow in the dark turns olive, so it warms towards amber, as a candlelit wall does. */
const warm = (h: number, l: number) => (h > 60 && h < 112 ? 60 + (h - 60) * Math.min(1, 0.25 + Math.max(0, l - 0.3)) : h);
const tint = (from: Lch, l: number, c: number) => fromLch({ l, c: Math.min(c, from.c * 0.8), h: warm(from.h, l) });
const coloured = (x: Lch) => x.c > 0.03;

export function backdrop(s: Pick<Resolved, "paper" | "envelope" | "accent" | "wax">): Backdrop {
  const [envelope, accent, wax] = [s.envelope, s.accent, s.wax].map(toLch);
  const dark = luminance(s.paper) < 0.18;
  const main = (dark ? [accent, envelope, wax] : [envelope, accent, wax]).find(coloured) ?? { l: 0.5, c: 0.02, h: 70 };
  const second = (dark ? [envelope, wax] : [accent, wax]).find(coloured) ?? main;
  const at = (l: number) => {
    // the lighter it has to be, the more colour it takes: a pale grey would look like nothing at all
    const c = 0.05 + 0.1 * (l - 0.2);
    return { l, c, color: tint(main, l, c), glow: tint(main, l + 0.09, c + 0.025) };
  };
  const apart = (x: ReturnType<typeof at>) => Math.min(...[x.color, x.glow].flatMap((y) => [contrast(y, s.paper), contrast(y, s.envelope)]));
  const steps: ReturnType<typeof at>[] = [];
  for (let l = 0.2; l <= 0.84; l += 0.02) {
    const x = at(l);
    // what's written over it has to read, in light ink or in dark
    if (contrast(LIGHT, x.glow) >= 4.5 || contrast(DARK, x.color) >= 4.5) steps.push(x);
  }
  // the deepest that parts from both; if none does, the one that comes closest
  const best = steps.find((x) => apart(x) >= APART) ?? steps.reduce((a, b) => (apart(b) > apart(a) ? b : a));
  const { l, c, color, glow } = best;
  const far = tint(second, l + 0.04, c + 0.02), floor = tint(second, l - 0.05, c);
  return {
    color, glow, ink: contrast(LIGHT, glow) >= 4.5 ? LIGHT : DARK,
    background: [
      `radial-gradient(75vmax 52vmax at 50% 44%, ${glow} 0%, transparent 70%)`,
      `radial-gradient(60vmax 48vmax at 8% -6%, ${far} 0%, transparent 72%)`,
      `radial-gradient(70vmax 50vmax at 96% 108%, ${floor} 0%, transparent 75%)`,
      color,
    ].join(", "),
  };
}
