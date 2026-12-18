/**
 * A zip, a ribbon, a foil and a few bits of confetti drawn flat, in SVG on the 300×200 envelope: for the link's preview,
 * which is drawn on the server without a browser (components/extras draws the lit, moving ones for people).
 */
import { mixHex, shade } from "../color";
import type { Cloth } from "../closure/model";
import { METAL_TINT, type Bit } from "./dress";

const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** The flap's edge, from its left corner round the tip to the right one. */
const EDGE = "M0 0 L137 110 Q150 120 163 110 L300 0";

export function FlatZip({ tape, metal, charms }: { tape: string; metal: keyof typeof METAL_TINT; charms: (string | null)[] }) {
  const m = METAL_TINT[metal];
  return (
    <g>
      <path d={EDGE} fill="none" stroke="#000" strokeOpacity=".12" strokeWidth="13" strokeLinejoin="round" transform="translate(0 1.5)" />
      <path d={EDGE} fill="none" stroke={shade(tape, -0.38)} strokeWidth="15.4" strokeLinejoin="round" />
      <path d={EDGE} fill="none" stroke={tape} strokeWidth="14" strokeLinejoin="round" />
      <path d={EDGE} fill="none" stroke={shade(m, -0.45)} strokeWidth="4.6" strokeDasharray="2 1.15" strokeLinejoin="round" transform="translate(0 .4)" />
      <path d={EDGE} fill="none" stroke={m} strokeWidth="4" strokeDasharray="2 1.15" strokeLinejoin="round" />
      <path d={EDGE} fill="none" stroke={mixHex(m, "#ffffff", 0.6)} strokeWidth="1.2" strokeDasharray="2 1.15" strokeLinejoin="round" transform="translate(-.4 -.8)" />
      {/* the slider and its pull, at the tip */}
      <path d="M141 106 Q150 102 159 106 Q160 114 155 121 Q150 123 145 121 Q140 114 141 106Z" fill={m} stroke={shade(m, -0.4)} strokeWidth=".8" />
      <circle cx="150" cy="121" r="3.4" fill="none" stroke={shade(m, -0.3)} strokeWidth="1.4" />
      {charms.length === 2
        ? charms.map((c, i) => c && <image key={i} href={c} x={150 + (i ? 4 : -47)} y={118} width={43} height={43} />)
        : charms[0] && <image href={charms[0]} x={121} y={121} width={58} height={58} />}
    </g>
  );
}

// The ribbon's words stay off: next/og draws no <text> inside an svg.
export function FlatRibbon({ cloth, color }: { cloth: Cloth; color: string }) {
  const dark = shade(color, -0.35), light = mixHex(color, "#ffffff", 0.35), y = 105;
  if (cloth === "twine") {
    const loops = [-1, 1].map((s) => `M150 ${y} C${150 + s * 30} ${y - 40} ${150 + s * 62} ${y - 20} ${150 + s * 4} ${y + 2}`);
    return (
      <g fill="none" strokeLinecap="round">
        {[-2.2, 2.2].map((d) => <line key={d} x1="0" y1={y + d} x2="300" y2={y + d} stroke={color} strokeWidth="1.9" strokeDasharray="3 1.2" />)}
        {loops.map((d) => <path key={d} d={d} stroke={dark} strokeWidth="3.4" />)}
        {loops.map((d) => <path key={`${d}b`} d={d} stroke={color} strokeWidth="2.2" strokeDasharray="3 1.2" />)}
        {[-1, 1].map((s) => <path key={s} d={`M150 ${y + 2} q${s * 12} 22 ${s * 22} 40`} stroke={color} strokeWidth="2.2" />)}
      </g>
    );
  }
  const sheen = cloth === "holo" ? ["#ff8ad4", "#ffe98a", "#8affd9", "#8ab4ff"] : [dark, light, color, dark];
  const half = cloth === "ribbed" ? 9.4 : 9.8;
  return (
    <g>
      <defs>
        <linearGradient id="rb-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dark} /><stop offset=".3" stopColor={light} /><stop offset=".7" stopColor={color} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id="rb-sheen" x1="0" y1="0" x2="1" y2="1">{sheen.map((c, i) => <stop key={i} offset={i / (sheen.length - 1)} stopColor={c} />)}</linearGradient>
      </defs>
      <rect x="0" y={y - half + 1.5} width="300" height={half * 2} fill="#000" fillOpacity=".14" />
      <rect x="0" y={y - half} width="300" height={half * 2} fill={cloth === "holo" ? "url(#rb-sheen)" : "url(#rb-band)"} />
      {cloth === "ribbed" && [0.1, 0.8].map((k) => <rect key={k} x="0" y={y - half + half * 2 * k} width="300" height={half * 0.2} fill={shade(color, -0.6)} />)}
      {/* the bow: two loops, two tails and the knot */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M150 ${y + 2} L${150 + s * 20} ${y + 44} L${150 + s * 14} ${y + 40} L${150 + s * 26} ${y + 50} L${150 + s * 31} ${y + 36} L${150 + s * 8} ${y}Z`} fill={dark} />
          <path d={`M150 ${y} C${150 + s * 34} ${y - 44} ${150 + s * 72} ${y - 26} ${150 + s * 56} ${y + 2} C${150 + s * 44} ${y + 18} ${150 + s * 18} ${y + 10} 150 ${y + 2}Z`} fill={cloth === "holo" ? "url(#rb-sheen)" : color} stroke={dark} strokeWidth=".8" />
          <path d={`M${150 + s * 10} ${y - 4} C${150 + s * 30} ${y - 30} ${150 + s * 56} ${y - 20} ${150 + s * 50} ${y - 2}`} fill="none" stroke={light} strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx="150" cy={y + 1} rx="8.5" ry="10" fill={color} stroke={dark} strokeWidth="1" />
      <path d={`M146 ${y - 6} Q150 ${y - 8} 154 ${y - 6}`} fill="none" stroke={light} strokeWidth="1.4" />
    </g>
  );
}

export function FlatFoil({ color }: { color: string }) {
  const R = 51, r = 42.5, cx = 150, cy = 100;
  const edge = Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * Math.PI * 2, k = R - 1.2 + 1.2 * Math.cos(a * 28); return `${(cx + k * Math.cos(a)).toFixed(2)} ${(cy + k * Math.sin(a)).toFixed(2)}`; }).join(" L");
  return (
    <g>
      <defs>
        <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(color, -0.3)} /><stop offset=".35" stopColor={mixHex(color, "#ffffff", 0.55)} /><stop offset=".55" stopColor={color} /><stop offset=".8" stopColor={mixHex(color, "#ffffff", 0.4)} /><stop offset="1" stopColor={shade(color, -0.35)} />
        </linearGradient>
      </defs>
      <path d={`M${edge}Z`} fill="#000" fillOpacity=".18" transform="translate(0 1.6)" />
      <path d={`M${edge}Z`} fill="#fffaf0" />
      <circle cx={cx} cy={cy} r={r + 3.6} fill="none" stroke={shade(color, -0.5)} strokeWidth=".7" />
      <circle cx={cx} cy={cy} r={r} fill="url(#foil)" />
      {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={cx} cy={cy} r={r * (0.3 + k * 0.05)} fill="none" stroke={k % 2 ? mixHex(color, "#ffffff", 0.5) : shade(color, -0.3)} strokeOpacity=".35" strokeWidth=".5" />)}
    </g>
  );
}

/** A few that slipped out under the flap's edges. */
export function FlatBits({ bits, tints }: { bits: Bit[]; tints: string[] }) {
  const shapes = bits.filter((b) => b !== "art" && b !== "art2");
  const kind = (i: number) => shapes.length ? shapes[i % shapes.length] : "round";
  return (
    <g>
      {Array.from({ length: 26 }, (_, i) => {
        const side = i % 2 ? 1 : -1, t = 0.06 + 0.8 * rnd(i + 2) ** 1.1, y = 118 - t * 108, ex = 150 + side * (150 * (1 - y / 121)), out = 2.5 + rnd(i + 70) * 6.5;
        const x = ex + side * out * 0.55, yy = y + out * 0.85, c = tints[Math.floor(rnd(i * 3 + 5) * tints.length)], a = rnd(i + 6) * 360, k = kind(i);
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${yy.toFixed(1)}) rotate(${a.toFixed(0)})`}>
            {k === "strip" ? <rect x="-1.2" y="-3.6" width="2.4" height="7.2" fill={c} /> : k === "star" ? <path d="M0 -4 L1 -1 L4 -1 L1.6 1 L2.5 4 L0 2.2 L-2.5 4 L-1.6 1 L-4 -1 L-1 -1Z" fill={c} />
              : k === "heart" || k === "petal" ? <path d="M0 3.4 C-5 -.4 -3 -4 0 -1.8 C3 -4 5 -.4 0 3.4Z" fill={c} /> : k === "zig" ? <path d="M-1.5 -3.5 L1.5 -1.7 L-1.5 0 L1.5 1.7 L-1.5 3.5" fill="none" stroke={c} strokeWidth="1.3" /> : <circle r="2.6" fill={c} />}
          </g>
        );
      })}
    </g>
  );
}
