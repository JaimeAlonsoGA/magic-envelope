import { Gift, Link2, Mail, MapPin, Music, Shirt } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { contrast, shade } from "@/lib/color";
import type { BlockType } from "@/lib/model";
import { SHAPE, styleVars, type Resolved } from "@/lib/styles";
import { Divider } from "../card/blocks";

const accent = "var(--c-accent)";
const tint = (n: number) => `color-mix(in srgb, var(--c-accent) ${n}%, transparent)`;
const head = { fontFamily: "var(--c-head)", fontWeight: "var(--c-head-weight)", letterSpacing: "var(--c-head-tracking)", textTransform: "var(--c-head-case)", color: accent } as CSSProperties;
const sub = { fontFamily: "var(--c-sub)", fontWeight: "var(--c-head-weight)" } as CSSProperties;
/** A line of writing. */
const Line = ({ w, strong }: { w: string; strong?: boolean }) => <span className="block h-[3px] rounded-full" style={{ width: w, background: strong ? accent : "currentColor", opacity: strong ? 1 : 0.55 }} />;
const Stack = ({ children, gap = "gap-1.5" }: { children: ReactNode; gap?: string }) => <span className={`flex w-full flex-col items-center ${gap}`}>{children}</span>;

// where a QR has ink: its three corners and some noise
const QR = ["1110101", "1010011", "1110110", "0001010", "1110111", "1010010", "1110101"];

/** What each block looks like on the letter, in miniature. No words: shapes, the style's own colours and its faces. */
function Drawing({ type, s }: { type: BlockType; s: Resolved }) {
  switch (type) {
    case "heading": return <span className="leading-none" style={{ ...head, fontSize: "calc(1.6rem * var(--c-head-scale))" }}>Aa</span>;
    case "text": return <Stack><Line w="66%" /><Line w="74%" /><Line w="42%" /></Stack>;
    case "signature":
      return (
        <svg viewBox="0 0 60 24" className="h-7 w-16" fill="none" stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 17C12 10 17 3 14 2c-4-1-6 17-2 18 4 0 6-9 9-9 2 0-2 8 1 8s4-8 7-8c2 0-2 8 1 8 4 0 4-9 7-8 2 1-2 8 2 8 5 0 9-5 16-6" />
        </svg>
      );
    case "divider": return <span className="block w-4/5"><Divider style="flourish" /></span>;
    case "date": return <Stack gap="gap-1"><Line w="26%" /><span className="leading-none" style={{ ...sub, fontSize: "calc(1.35rem * var(--c-sub-scale))" }}>15</span><Line w="38%" strong /></Stack>;
    case "place": return <Stack><MapPin size={20} strokeWidth={1.75} color={accent} /><Line w="52%" /></Stack>;
    case "countdown":
      return (
        <span className="flex gap-1.5">
          {["09", "30"].map((n) => <span key={n} className={`grid h-8 w-8 place-items-center leading-none tabular-nums ${SHAPE[s.shape].box} !rounded-[5px] !shadow-none`} style={{ ...sub, fontSize: "calc(.9rem * var(--c-sub-scale))" }}>{n}</span>)}
        </span>
      );
    case "agenda":
      return (
        <span className="relative flex w-3/5 flex-col gap-2">
          <span className="absolute inset-y-1 left-[3px] w-px" style={{ background: tint(50) }} />
          {["80%", "55%", "68%"].map((w) => <span key={w} className="flex items-center gap-2"><span className="relative h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: accent }} /><Line w={w} /></span>)}
        </span>
      );
    case "rsvp":
      return (
        <span className="flex gap-1.5">
          {["M4 8.5 7 11.5 12.5 5", "M5 5 11 11M11 5 5 11"].map((d, i) => (
            <span key={d} className="grid h-7 w-8 place-items-center rounded-full border" style={{ borderColor: accent, background: i ? undefined : accent }}>
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke={i ? accent : s.onAccent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
            </span>
          ))}
        </span>
      );
    case "reply": return <Stack><Mail size={24} strokeWidth={1.6} color={accent} /><Line w="40%" strong /></Stack>;
    case "dress": return <Stack><Shirt size={20} strokeWidth={1.75} color={accent} /><span className="flex gap-1">{[100, 60, 28].map((n) => <span key={n} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: tint(n) }} />)}</span></Stack>;
    case "gift": return <Gift size={26} strokeWidth={1.6} color={accent} />;
    case "image":
      return (
        <svg viewBox="0 0 48 32" className="h-9 w-14 rounded-[3px]" style={{ background: tint(22) }}>
          <circle cx="35" cy="10" r="4" fill={accent} /><path d="M0 32V25L13 12 26 25 33 19 48 30V32Z" fill={accent} opacity=".75" />
        </svg>
      );
    case "music": return <span className="flex w-4/5 items-center gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-[4px]" style={{ background: tint(22) }}><Music size={17} color={accent} /></span><span className="flex flex-1 flex-col gap-1.5"><Line w="90%" /><Line w="60%" strong /></span></span>;
    case "link": return <span className={`flex h-7 w-4/5 items-center justify-center gap-1.5 ${SHAPE[s.shape].action} pointer-events-none !shadow-none`}><Link2 size={15} className="shrink-0" /><Line w="45%" /></span>;
    case "qr": return <svg viewBox="0 0 7 7" className="h-9 w-9" shapeRendering="crispEdges">{QR.flatMap((r, y) => [...r].map((on, x) => on === "1" && <rect key={`${x}${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />))}</svg>;
    case "video":
      return (
        <span className="grid h-9 w-14 place-items-center rounded-[4px]" style={{ background: tint(22) }}>
          <span className="grid h-5 w-5 place-items-center rounded-full" style={{ background: accent }}>
            <svg viewBox="0 0 10 10" className="ml-[1px] h-2.5 w-2.5"><path d="M2 1 9 5 2 9Z" fill={s.onAccent} /></svg>
          </span>
        </span>
      );
    case "surprise":
      return (
        <svg viewBox="0 0 120 100" className="h-10 w-12" aria-hidden>
          <rect x="12" y="42" width="96" height="54" rx="4" fill={accent} /><rect x="53" y="42" width="14" height="54" fill={s.paper} />
          <rect x="6" y="28" width="108" height="18" rx="4" fill={accent} /><rect x="53" y="28" width="14" height="18" fill={s.paper} />
          <path d="M60 28C50 10 32 12 36 22c3 7 16 7 24 6ZM60 28C70 10 88 12 84 22c-3 7-16 7-24 6Z" fill={s.paper} stroke={accent} strokeWidth="3" />
        </svg>
      );
    case "stamp": return null; // it lives on the envelope
  }
}

/** The style's accent, deepened (or lifted, on dark paper) only as far as a drawing this small needs to be seen. */
function legible({ accent, paper, dark }: Resolved) {
  for (let k = 0; k < 1; k += 0.04) { const c = shade(accent, dark ? k : -k); if (contrast(c, paper) >= 3) return c; }
  return accent;
}

/** A block as it will look in this invitation: its paper, its ink and its type, small. The paper is plain: at this size a pattern would cover the drawing. */
export function BlockPicture({ type, s }: { type: BlockType; s: Resolved }) {
  return (
    <span aria-hidden style={{ ...styleVars(s), background: s.paper, "--c-accent": legible(s) } as CSSProperties} className="flex h-14 w-full items-center justify-center overflow-hidden rounded-lg shadow-[inset_0_0_0_1px_rgb(128_128_128/.28)]">
      <Drawing type={type} s={s} />
    </span>
  );
}
