"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { shade } from "@/lib/color";
import { ENV, envelopePalette, parseSeal, sealOutline, sealPalette, type SealMark, type SealShape } from "@/lib/craft";
import { SLOT_LIMIT, STAMPS, type StampId, type Trim } from "@/lib/mail";
import type { EnvSlot } from "@/lib/model";
import { SEAL_ICON } from "./seal-icons";

/* ───────────── Wax seal ─────────────
 * Symmetric, fully opaque wax in one of four shapes (lib/craft.ts). The mark is drawn from vector
 * icons on a fixed 24-grid (never font glyphs), so every mark is centred and weighted the same, and
 * engraved twice — a lit lip + the recess — in colours chosen to read on any wax.
 */

/** The pressed mark, drawn once per layer (upper shadow, lit lip, recess). */
function Mark({ mark, color, dx = 0 }: { mark: SealMark; color: string; dx?: number }) {
  const text = (t: string, x: number, size: number) => (
    <text x={x + dx} y={51 + dx} textAnchor="middle" dominantBaseline="central" fill={color} fontSize={size} style={{ fontFamily: "var(--font-fell)" }}>{t}</text>
  );
  switch (mark.kind) {
    case "icon":
      return <g transform={`translate(${32 + dx} ${32 + dx}) scale(1.5)`}>{SEAL_ICON[mark.icon](color)}</g>;
    case "initials":
      return text(mark.text, 50, [0, 34, 27, 21][[...mark.text].length] ?? 21);
    case "couple":
      return (
        <>
          {text(mark.a, 33, 24)}
          <g transform={`translate(${44 + dx} ${45 + dx}) scale(.5)`}>{SEAL_ICON.heart(color)}</g>
          {text(mark.b, 67, 24)}
        </>
      );
    default:
      return null;
  }
}

/** Wax disc on a 100×100 grid. The shade is more wax, not a filter: a filter is its own layer and slips off the flap. */
function SealGraphic({ value, shape, color, shadow = false }: { value: string; shape: SealShape; color: string; shadow?: boolean }) {
  const gid = `seal${useId().replace(/\W/g, "")}`;
  const p = sealPalette(color);
  const mark = parseSeal(value);
  return (
    <>
      <defs>
        <radialGradient id={gid} cx="38%" cy="32%" r="72%">
          <stop offset="0" stopColor={p.light} />
          <stop offset=".55" stopColor={p.base} />
          <stop offset="1" stopColor={p.dark} />
        </radialGradient>
      </defs>
      {shadow && [1.5, 0.9, 0.4].map((dy, i) => (
        <path key={dy} d={sealOutline(50, 50 + dy, 46, shape)} fill={`rgb(0 0 0 / ${0.05 + i * 0.04})`} />
      ))}
      <path d={sealOutline(50, 50, 46, shape)} fill={`url(#${gid})`} />
      {/* pressed face: lit lower-right lip + shadowed upper-left lip read as an impression */}
      <circle cx="50.8" cy="50.8" r="31" fill="none" stroke={p.rimLight} strokeWidth="1.6" />
      <circle cx="50" cy="50" r="31" fill={p.face} stroke={p.rim} strokeWidth="2.2" />
      <Mark mark={mark} color={p.markShadow} dx={-0.7} />
      <Mark mark={mark} color={p.markEdge} dx={1} />
      <Mark mark={mark} color={p.mark} />
    </>
  );
}

export function Seal({ value, shape = "scallop", color, size = 72, className = "", style }: {
  value: string; shape?: SealShape; color: string; size?: number; className?: string; style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={{ filter: "drop-shadow(0 2px 2px rgb(0 0 0 / .22))", ...style }} aria-hidden>
      <SealGraphic value={value} shape={shape} color={color} />
    </svg>
  );
}

/* ───────────── Postage stamp ───────────── */

/** Perforated postage stamp: paper edge with punched holes, a coloured plate, motif and value. */
export function Stamp({ id, className = "", style }: { id: StampId; className?: string; style?: CSSProperties }) {
  const st = STAMPS[id];
  const mid = `st${useId().replace(/\W/g, "")}`;
  const W = 80, H = 98, r = 2.6, step = 8;
  const holes: [number, number][] = [];
  for (let x = step / 2; x < W; x += step) holes.push([x, 0], [x, H]);
  for (let y = step / 2 + 1; y < H; y += step) holes.push([0, y], [W, y]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} style={{ filter: "drop-shadow(0 1px 1.5px rgb(0 0 0 / .25))", ...style }} aria-hidden>
      <defs>
        <mask id={mid}>
          <rect width={W} height={H} rx="2" fill="#fff" />
          {holes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" />)}
        </mask>
      </defs>
      <g mask={`url(#${mid})`}>
        <rect width={W} height={H} rx="2" fill="#fbf8f1" />
        <rect x="7" y="7" width={W - 14} height={H - 14} rx="2" fill={st.bg} />
        <rect x="9.5" y="9.5" width={W - 19} height={H - 19} rx="1.5" fill="none" stroke={st.ink} strokeOpacity=".35" strokeWidth=".8" />
        <text x={W / 2} y={H / 2 - 2} textAnchor="middle" dominantBaseline="central" fontSize="30">{st.motif}</text>
        <text x={W - 14} y={H - 14} textAnchor="end" fontSize="11" fontWeight="700" fill={st.ink} style={{ fontFamily: "var(--font-fell)" }}>{st.value}</text>
      </g>
    </svg>
  );
}

/** Postmark: a ring and wavy cancellation lines in thin, solid ink. */
function Postmark({ ink, className = "" }: { ink: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 50" className={className} aria-hidden>
      <circle cx="25" cy="25" r="18" fill="none" stroke={ink} strokeWidth="1.4" />
      <circle cx="25" cy="25" r="13" fill="none" stroke={ink} strokeWidth=".8" />
      {[14, 22, 30, 38].map((y) => (
        <path key={y} d={`M46 ${y} q8 -5 16 0 t16 0 t16 0 t16 0`} fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
      ))}
    </svg>
  );
}

/* ───────────── Envelope model ───────────── */

/** A filled slot, resolved for drawing (same properties as the letter's block of that type). */
export type SlotView =
  | { kind: "heading"; text: string; size: "md" | "lg" | "xl" }
  | { kind: "text"; text: string; align: "left" | "center" }
  | { kind: "stamp"; id: StampId };

/** Everything needed to draw an envelope (built by envelopeOf() from a letter + guest). */
export type EnvModel = {
  paper: string; // envelope stock
  letter: string; // letter paper colour
  wax: string;
  ink: string; // handwriting on the envelope
  seal: string; // seal value (lib/craft.ts); "" = no seal
  sealShape: SealShape;
  trim: Trim;
  hand: string; // CSS font for addresses
  slots: Partial<Record<EnvSlot, SlotView>>; // filled slots only
};

/** Where each slot sits (percent of the envelope). Shared by rendering and the editor's tap targets. */
export const SLOT_BOX: Record<EnvSlot, CSSProperties> = {
  "front-tl": { left: "7%", top: "9%", width: "42%", height: "26%" },
  "front-tr": { right: "6%", top: "8%", width: "17%", height: "34%" },
  "front-center": { left: "18%", top: "37%", width: "64%", height: "26%" }, // centred on the envelope
  "front-bl": { left: "7%", bottom: "8%", width: "30%", height: "16%" },
  "back-center": { left: "20%", bottom: "6%", width: "60%", height: "15%" },
};

/** Text size per slot (small in the corners, larger under the seal); titles scale with their own size. */
const TEXT_SIZE: Record<EnvSlot, string> = {
  "front-tl": "clamp(.6rem, 2.4vw, .85rem)", "front-tr": "clamp(.6rem, 2.4vw, .85rem)",
  "front-center": "clamp(.9rem, 3.6vw, 1.25rem)", "front-bl": "clamp(.6rem, 2.4vw, .85rem)",
  "back-center": "clamp(.75rem, 3vw, 1rem)",
};
export const TITLE_SIZE = { md: "clamp(1.05rem, 5vw, 1.7rem)", lg: "clamp(1.25rem, 6vw, 2.1rem)", xl: "clamp(1.45rem, 7vw, 2.5rem)" };
/** Where in its box a slot's content sits vertically. */
const V_ALIGN: Record<EnvSlot, string> = {
  "front-tl": "items-start", "front-tr": "items-start justify-end", "front-center": "items-center", "front-bl": "items-end", "back-center": "items-center",
};

/** One filled slot. */
function SlotItem({ slot, item, env }: { slot: EnvSlot; item: SlotView; env: EnvModel }) {
  const align = item.kind === "text" && item.align === "left" ? "justify-start text-left" : "justify-center text-center";
  return (
    <div className={`absolute flex ${V_ALIGN[slot]} ${item.kind === "stamp" ? "" : align}`} style={SLOT_BOX[slot]}>
      {item.kind !== "stamp" && (
        // clamped to the slot's line budget; single-line slots truncate (a long {name} ends in "…")
        <span className={`min-w-0 max-w-full leading-tight ${SLOT_LIMIT[slot].lines === 1 ? "truncate" : "whitespace-pre-line"}`}
          style={{
            fontFamily: env.hand, color: env.ink, fontSize: item.kind === "heading" ? TITLE_SIZE[item.size] : TEXT_SIZE[slot],
            ...(SLOT_LIMIT[slot].lines > 1 ? { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: SLOT_LIMIT[slot].lines, overflow: "hidden" } : {}),
          }}>
          {item.text}
        </span>
      )}
      {item.kind === "stamp" && <Stamp id={item.id} className="h-full max-h-full w-auto" />}
    </div>
  );
}

/* ───────────── Envelope front (address side) ───────────── */

function TrimLayer({ trim, paper, ink }: { trim: Trim; paper: string; ink: string }) {
  switch (trim) {
    case "airmail":
      return (
        <div className="absolute inset-0 rounded-[6px]"
          style={{ background: "repeating-linear-gradient(135deg, #c8312f 0 10px, #fbf8f1 10px 18px, #2a56c6 18px 28px, #fbf8f1 28px 36px)" }}>
          <div className="absolute inset-[7px] rounded-[3px]" style={{ background: paper }} />
        </div>
      );
    case "gold":
      return <div className="absolute inset-[5%] rounded-[3px] border border-[#cfae62] shadow-[inset_0_0_0_3px_transparent,inset_0_0_0_4px_#cfae62]" />;
    case "pixel":
      return <div className="absolute inset-[4%] rounded-[3px] border-4" style={{ borderColor: ink }} />;
    case "dashed":
      return <div className="absolute inset-[4%] rounded-[3px] border-2 border-dashed" style={{ borderColor: ink }} />;
    case "none":
      return null;
  }
}

/**
 * Round each face: a hairline of light if the envelope is too dark for what is behind it (backdrop.ts), and its
 * shadow. Nothing, unless the page sets them. On the faces and not as a filter around them: they turn with the
 * envelope, look the same on the layered back, and Safari's engine loses a hairline inside a filter.
 */
const AROUND = "0 0 0 1px var(--rim-envelope, transparent), var(--env-shadow, 0 0 transparent)";

export function EnvelopeFront({ env, className = "" }: { env: EnvModel; className?: string }) {
  const c = envelopePalette(env.paper);
  const stamp = env.slots["front-tr"]?.kind === "stamp";
  return (
    <div data-face className={`relative aspect-[3/2] w-full overflow-hidden rounded-[6px] ${className}`} style={{ background: env.paper, boxShadow: `inset 0 0 0 .8px ${c.edge}, ${AROUND}` }}>
      <TrimLayer trim={env.trim} paper={env.paper} ink={env.ink} />
      {(Object.keys(env.slots) as EnvSlot[]).filter((s) => s.startsWith("front")).map((s) => (
        <SlotItem key={s} slot={s} item={env.slots[s]!} env={env} />
      ))}
      {/* the postmark is inked like the handwriting, so it reads on any paper */}
      {stamp && <Postmark ink={env.ink} className="absolute right-[15%] top-[20%] w-[24%] opacity-80" />}
    </div>
  );
}

/* ───────────── Envelope back (flap side) ───────────── */

/**
 * The back is built from flat layers with their own z-index and NO stacking context around them, so
 * when the guest opens it the real letter (components/card/reveal.tsx, z = LAYER.letter) slides
 * between them: in front of the inside and the open flap, behind the pockets. Every layer covers the
 * same box, so one transform (data-env-piece) moves the whole envelope.
 */
export const LAYER = { shadow: 30, inside: 31, flapOpen: 32, letter: 35, pockets: 37, flapClosed: 38 } as const;

/** Where the letter sits in the pocket (fractions of the envelope), shared with the opening timeline. */
export const POCKET = { x: 0.06, y: 0.05, w: 0.88, hidden: 0.9 } as const; // below `hidden` the pockets cover it

/** Rounded like the SVG's rx (6 of 300×200), as a CSS radius on a box of the same proportions. */
const ENV_RADIUS = `${(ENV.radius / ENV.w) * 100}% / ${(ENV.radius / ENV.h) * 100}%`;
/** Seal diameter as a fraction of the envelope width, drawn in the flap's own coordinates. */
const SEAL_SCALE = (ENV.w * 0.26) / 100;

export function EnvelopeBack({ env, opener = false, ref, className = "" }: {
  env: EnvModel;
  /** For the opener: the layers join the page's stacking context (elsewhere they're isolated) and the
   *  envelope draws its own shadow as a layer (a filter around it would trap the layers). */
  opener?: boolean;
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
}) {
  const c = envelopePalette(env.paper);
  const clip = `env${useId().replace(/\W/g, "")}`;
  const edge = { stroke: c.edge, strokeWidth: 0.8, strokeLinejoin: "round" as const };
  const under = env.slots["back-center"];
  const piece = "absolute inset-0 origin-top-left";

  return (
    <div ref={ref} className={`relative aspect-[3/2] w-full ${opener ? "" : "isolate"} ${className}`}>
      {opener && <div data-env-piece className={piece} style={{ zIndex: LAYER.shadow, borderRadius: ENV_RADIUS, boxShadow: AROUND }} aria-hidden />}
      {!opener && <div className={piece} style={{ borderRadius: ENV_RADIUS, boxShadow: AROUND }} aria-hidden />}

      {/* inside of the envelope: light falls in from the opening, the bottom of the pocket is in shade */}
      <svg data-env-piece viewBox="0 0 300 200" className={`${piece} h-full w-full`} style={{ zIndex: LAYER.inside }} aria-hidden>
        <defs>
          <linearGradient id={`${clip}in`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={shade(c.inside, 0.1)} /><stop offset="1" stopColor={shade(c.inside, -0.22)} />
          </linearGradient>
        </defs>
        <rect x=".4" y=".4" width="299.2" height="199.2" rx={ENV.radius} fill={`url(#${clip}in)`} stroke={c.edge} strokeWidth=".8" />
      </svg>

      {/* front pockets (+ what's written on them) */}
      <div data-env-piece className={piece} style={{ zIndex: LAYER.pockets }}>
        <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs><clipPath id={clip}><rect width="300" height="200" rx={ENV.radius} /></clipPath></defs>
          <g clipPath={`url(#${clip})`}>
            <path d={ENV.left} fill={c.side} {...edge} />
            <path d={ENV.right} fill={c.side} {...edge} />
            <path d={ENV.bottom} fill={c.bottom} {...edge} />
          </g>
        </svg>
        {under && <SlotItem slot="back-center" item={under} env={env} />}
      </div>

      {/* top flap, hinged on the top edge: outer face (with the seal pressed on it) + the inside on its back */}
      <div data-env-piece data-env-flap className={piece} style={{ zIndex: LAYER.flapClosed, perspective: opener ? 1400 : undefined }}>
        {/* preserve-3d only while this back can open. During a turn-over the inside face's rotateX
            would be its own plane and the wax would settle a frame late. */}
        <div data-env-hinge className={`absolute inset-0 origin-top ${opener ? "[transform-style:preserve-3d]" : ""}`}>
          <div className="absolute inset-0 [backface-visibility:hidden]">
            {/* The seal is paths in this same SVG. Its own element, translate, or filter would be
                composited apart from the paper and slide for a frame at the end of the turn. */}
            <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full" aria-hidden>
              <path d={ENV.flap} fill={c.flap} {...edge} />
              {env.seal && (
                <g data-seal transform={`translate(${ENV.seal.x} ${ENV.seal.y}) scale(${SEAL_SCALE}) translate(-50 -50)`}>
                  <SealGraphic value={env.seal} shape={env.sealShape} color={env.wax} shadow />
                </g>
              )}
            </svg>
          </div>
          {/* The back face is turned around its own centre, so its flap is drawn pre-mirrored
              (y → h − y); both flips then compose into a flap hinged on the top edge. */}
          <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full [backface-visibility:hidden]" style={{ transform: "rotateX(180deg)" }} aria-hidden>
            <defs>
              <linearGradient id={`${clip}fl`} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor={shade(c.inside, -0.12)} /><stop offset="1" stopColor={shade(c.inside, 0.08)} />
              </linearGradient>
            </defs>
            <path d={ENV.flap} transform={`translate(0 ${ENV.h}) scale(1 -1)`} fill={`url(#${clip}fl)`} {...edge} />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Both faces ───────────── */

/** The envelope with both faces; `side` turns it over with a 3D flip. */
export function EnvelopeFlip({ env, side, className = "", overlay }: { env: EnvModel; side: "front" | "back"; className?: string; overlay?: { front?: ReactNode; back?: ReactNode } }) {
  return (
    <div className={`relative aspect-[3/2] w-full ${className}`} style={{ perspective: 1600 }}>
      <div className="absolute inset-0 transition-transform duration-[650ms] ease-[cubic-bezier(.4,0,.2,1)]"
        style={{ transformStyle: "preserve-3d", transform: side === "back" ? "rotateY(180deg)" : "none" }}>
        {/* a turned-away face is hidden *and* inert: backface-visibility alone still lets it catch taps */}
        <div className="absolute inset-0 [backface-visibility:hidden]" inert={side === "back"}>
          <EnvelopeFront env={env} />
          {overlay?.front}
        </div>
        <div className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: "rotateY(180deg)" }} inert={side === "front"}>
          <EnvelopeBack env={env} />
          {overlay?.back}
        </div>
      </div>
    </div>
  );
}

const FLIP_MS = 700;
/** The shadow it casts on what is behind. */
const ENV_SHADOW = "0 14px 32px rgb(0 0 0 / .42)";

/**
 * Guest-facing envelope, centred in its box. Like real mail, in two gestures: the first tap turns the
 * addressed front over; the second opens it. The opening itself is played by the caller (reveal.tsx):
 * `onReady` hands it the layered back as soon as it shows (so the letter can be slipped into the pocket
 * ahead of time), `onOpen` says go. No words say "tap": after a pause the envelope tilts up and stays a little
 * askew, and once turned over its flap lifts (reveal.tsx), like something about to be opened.
 */
/** The sealed envelope's name on each side, for whoever can't see it. */
export type OpenerWords = { turn: string; open: string };

const TILT = "translateY(-6px) rotate(-1.6deg)";

export function EnvelopeOpener({ env, startFront, words, onReady, onOpen, onHint }: {
  env: EnvModel; startFront: boolean; words: OpenerWords; onReady: (envelope: HTMLDivElement) => void; onOpen: () => void;
  /** The pointer or the keyboard reached the back: the caller, who owns the flap, lifts it. */
  onHint: () => void;
}) {
  const [phase, setPhase] = useState<"front" | "flipping" | "back" | "open">(startFront ? "front" : "back");
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const back = phase === "back" || phase === "open";
  useEffect(() => {
    if (back && backRef.current) onReady(backRef.current);
  }, [back]); // eslint-disable-line react-hooks/exhaustive-deps

  const tilt = useRef<Animation>(undefined);
  useEffect(() => {
    const el = frontRef.current;
    if (!el || !startFront) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    tilt.current = el.animate([
      { transform: "none", easing: "cubic-bezier(.3,0,.2,1)" },
      { transform: "translateY(-12px) rotate(-3deg)", offset: 0.45, easing: "cubic-bezier(.4,0,.2,1)" },
      { transform: TILT },
    ], { duration: still ? 1 : 900, delay: still ? 0 : 1300, fill: "forwards" });
    return () => tilt.current?.cancel();
  }, [startFront]);
  const lift = () => {
    if (phase === "back") return onHint();
    const a = tilt.current;
    if (phase === "front" && a && a.playState === "running" && (a.currentTime as number) < 1300) a.currentTime = 1300; // no need to wait
  };

  const go = () => {
    if (phase === "front") {
      setPhase("flipping");
      // the flip ends on the back face; swap in the layered (identical) back, closed, and wait for the next tap
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const el = frontRef.current!;
      const from = getComputedStyle(el).transform;
      tilt.current?.cancel();
      if (!reduced) el.animate([{ transform: from }, { transform: "none" }], { duration: FLIP_MS / 2, easing: "ease-out" });
      timer.current = setTimeout(() => setPhase("back"), reduced ? 0 : FLIP_MS);
    } else if (phase === "back") {
      setPhase("open");
      onOpen();
    }
  };

  return (
    // no transform / opacity / filter around this box: any of those would trap the flap's layers,
    // and the letter (a higher layer on the page) would paint on top of the sealed envelope.
    <div className="flex h-full flex-col items-center justify-center px-6" style={{ "--env-shadow": ENV_SHADOW } as React.CSSProperties}>
      <div role="button" tabIndex={0} onClick={go} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go())}
        onPointerEnter={lift} onFocus={lift}
        // named by what to do, then what it says (the guest's name on it), so the name matches what's seen
        aria-labelledby={`${uid}-do ${uid}-env`} aria-disabled={phase === "flipping" || phase === "open"}
        className={`group/env w-[min(100%,32rem,56dvh)] rounded-md focus-visible:outline-2 focus-visible:outline-offset-[14px] focus-visible:outline-dashed focus-visible:outline-[var(--over,var(--violet))] ${phase === "open" ? "" : "cursor-pointer"}`}>
        {/* polite: a screen reader hears the second step after the first */}
        <span id={`${uid}-do`} aria-live="polite" className="sr-only">{phase === "front" || phase === "flipping" ? words.turn : words.open}</span>
        <div id={`${uid}-env`}>
          {back
            ? <EnvelopeBack ref={backRef} env={env} opener />
            : <div ref={frontRef} data-tilt>
                <div className="transition-transform duration-200 ease-out group-hover/env:-translate-y-1 group-active/env:scale-[.985]">
                  <EnvelopeFlip env={env} side={phase === "flipping" ? "back" : "front"} />
                </div>
              </div>}
        </div>
      </div>
    </div>
  );
}
