"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { shade } from "@/lib/color";
import { ENV, envelopePalette } from "@/lib/craft";
import { SLOT_LIMIT, STAMPS, type StampId, type Trim } from "@/lib/mail";
import type { EnvSlot } from "@/lib/model";
import { ClosureStill, isDrawn, Ticket, type ClosureModel } from "./closure/still";
import { ROOM } from "./closure/motion";
import type { Bits } from "./extras/confetti";
import type { LiningLook } from "./extras/lining";
import type { Face, Postal } from "./extras/stamp";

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

/** Where the drawn stamp and its postmark lie on the front (components/extras/stamp.ts STAMP_BOX), in percent. */
const STAMP_BOX = { x: 178, y: 4, w: 118, h: 100 };
const STAMP_STYLE: CSSProperties = { left: `${(STAMP_BOX.x / 300) * 100}%`, top: `${(STAMP_BOX.y / 200) * 100}%`, width: `${(STAMP_BOX.w / 300) * 100}%`, height: `${(STAMP_BOX.h / 200) * 100}%` };

/** A picture drawn in the browser by components/extras, once it is ready. */
export function useMade(key: string, make: (() => Promise<string>) | null): string | null {
  const [made, setMade] = useState<{ key: string; src: string } | null>(null);
  useEffect(() => {
    if (!make) return;
    let live = true;
    make().then((src) => live && setMade({ key, src }), (e) => console.error("not drawn", e));
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- the key says what it draws
  return make && made?.key === key ? made.src : null;
}

/** The drawn or photo stamp alone, for the corner of the letter once it's open. Null for a classic stamp, or one not kept. */
export function useStampPicture(env: EnvModel) {
  const s = env.slots["front-tr"], it = s?.kind === "stamp" && s.face && s.keep ? s : null;
  return useMade(JSON.stringify(it ? [it.face, it.postal ?? null] : null), it ? () => import("./extras/stamp").then((m) => m.stampPicture(it.face!, it.postal)) : null);
}

/** The occasion's drawing, a picture or a drawing as a stamp, with a postmark if it has one. */
function DrawnStamp({ face, postal, ink }: { face: Face; postal?: Postal; ink: string }) {
  const src = useMade(JSON.stringify([face, postal ?? null, ink]), () => import("./extras/stamp").then((m) => m.stamped(face, postal, ink)));
  // eslint-disable-next-line @next/next/no-img-element -- drawn here, a data URL
  return src ? <img data-stamp src={src} alt="" className="pointer-events-none absolute max-w-none" style={STAMP_STYLE} /> : null;
}

/** Where the postmark is pressed (components/extras/stamp.ts MARK_AT), in percent. */
const MARK = { x: 183, y: 10, w: 112, h: 50, turn: -5 };
/** A postmark with its own words, pressed beside and over a classic stamp. */
function PostalMark({ postal, ink }: { postal: Postal; ink: string }) {
  const src = useMade(JSON.stringify([postal, ink]), () => import("./extras/stamp").then((m) => m.markPicture(postal, ink)));
  // eslint-disable-next-line @next/next/no-img-element -- drawn here, a data URL
  return src ? <img data-postmark src={src} alt="" className="pointer-events-none absolute max-w-none opacity-80"
    style={{ left: `${(MARK.x / 300) * 100}%`, top: `${(MARK.y / 200) * 100}%`, width: `${(MARK.w / 300) * 100}%`, height: `${(MARK.h / 200) * 100}%`, transform: `rotate(${MARK.turn}deg)`, transformOrigin: "22% 50%" }} /> : null;
}

/* ───────────── Envelope model ───────────── */

/** A filled slot, resolved for drawing (same properties as the letter's block of that type). */
export type SlotView =
  | { kind: "heading"; text: string; size: "md" | "lg" | "xl" }
  | { kind: "text"; text: string; align: "left" | "center" }
  /** `face`: drawn, photo or hand-drawn, else the classic `id`. `postal`: its postmark's words (none without). `mark`: the plain postmark of
   *  a classic stamp from before postmarks could be chosen. `keep`: it stays on a corner of the open letter. */
  | { kind: "stamp"; id: StampId; face?: Face; postal?: Postal; mark?: "plain"; keep?: boolean };

/** Everything needed to draw an envelope (built by envelopeOf() from a letter + guest). */
export type EnvModel = {
  paper: string; // envelope stock
  letter: string; // letter paper colour
  wax: string;
  ink: string; // handwriting on the envelope
  closure: ClosureModel; // what holds the flap shut (lib/closure)
  trim: Trim;
  hand: string; // CSS font for addresses
  slots: Partial<Record<EnvSlot, SlotView>>; // filled slots only
  lining?: LiningLook; // inside, seen as the flap lifts (components/extras/lining.ts)
  confetti?: Bits; // a few peek out under the flap; the rest burst out as it opens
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
      {item.kind === "stamp" && !item.face && <Stamp id={item.id} className="h-full max-h-full w-auto" />}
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
  const slot = env.slots["front-tr"], classic = slot?.kind === "stamp" && !slot.face ? slot : null, drawn = slot?.kind === "stamp" && slot.face ? slot : null;
  return (
    <div data-face className={`relative aspect-[3/2] w-full overflow-hidden rounded-[6px] ${className}`} style={{ background: env.paper, boxShadow: `inset 0 0 0 .8px ${c.edge}, ${AROUND}` }}>
      <TrimLayer trim={env.trim} paper={env.paper} ink={env.ink} />
      {(Object.keys(env.slots) as EnvSlot[]).filter((s) => s.startsWith("front")).map((s) => (
        <SlotItem key={s} slot={s} item={env.slots[s]!} env={env} />
      ))}
      {/* the postmark is inked like the handwriting, so it reads on any paper */}
      {classic?.mark && <Postmark ink={env.ink} className="absolute right-[15%] top-[20%] w-[24%] opacity-80" />}
      {classic?.postal && <PostalMark postal={classic.postal} ink={env.ink} />}
      {drawn && <DrawnStamp face={drawn.face!} postal={drawn.postal} ink={env.ink} />}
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
export const LAYER = { shadow: 30, inside: 31, flapOpen: 32, letter: 35, pockets: 37, flapClosed: 38, closure: 39 } as const;

/** Where the letter sits in the pocket (fractions of the envelope), shared with the opening timeline. */
export const POCKET = { x: 0.06, y: 0.05, w: 0.88, hidden: 0.9 } as const; // below `hidden` the pockets cover it

/** Rounded like the SVG's rx (6 of 300×200), as a CSS radius on a box of the same proportions. */
const ENV_RADIUS = `${(ENV.radius / ENV.w) * 100}% / ${(ENV.radius / ENV.h) * 100}%`;
/** The sheets a closure comes off on (closure/motion.ts), with room around the envelope for what leaves it. */
const OVER: CSSProperties = {
  left: `${(-ROOM / ENV.w) * 100}%`, top: `${(-ROOM / ENV.h) * 100}%`, width: `${((ENV.w + 2 * ROOM) / ENV.w) * 100}%`, height: `${((ENV.h + 2 * ROOM) / ENV.h) * 100}%`,
};
const Sheet = ({ on }: { on: "flap" | "pocket" | "top" | "inside" | "peek" }) => <canvas data-closure={on} width={1} height={1} className="pointer-events-none absolute max-w-none" style={OVER} aria-hidden />;

/** The lining's sheet, glued in a finger short of the edges: on the pocket's inside, and on the back of the flap. */
const LINING_H = 324, LINING_TOP = 124;
const TIP = "M15 0 L285 0 L160.5 101.5 Q150 109.5 139.5 101.5 Z";
function Lined({ href, id, part, edge }: { href: string; id: string; part: "pocket" | "flap"; edge: string }) {
  const img = (t?: string) => <image href={href} x={0} y={-LINING_TOP} width={300} height={LINING_H} preserveAspectRatio="none" transform={t} />;
  if (part === "pocket") return (
    <g data-lining>
      <defs>
        <clipPath id={`${id}la`}><rect x={7} y={-2} width={286} height={204} /></clipPath>
        <linearGradient id={`${id}ls`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset=".1" stopColor="#000" stopOpacity=".08" /><stop offset=".6" stopColor="#000" stopOpacity=".26" /></linearGradient>
      </defs>
      <g clipPath={`url(#${id}la)`}>{img()}<rect width="300" height="200" fill={`url(#${id}ls)`} /></g>
    </g>
  );
  // the flap is drawn upside down there: its tip is up once it is open
  return (
    <g data-lining transform="translate(0 200) scale(1 -1)">
      <defs>
        <clipPath id={`${id}lb`}><path d={TIP} /></clipPath>
        <linearGradient id={`${id}lf`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset=".09" stopColor="#000" stopOpacity=".04" /><stop offset=".55" stopColor="#fff" stopOpacity=".14" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <path d={TIP} fill="none" stroke={edge} strokeOpacity=".5" strokeWidth="1.6" transform="translate(0 -.5)" />
      <g clipPath={`url(#${id}lb)`}>{img("scale(1 -1)")}<rect width="300" height="120" fill={`url(#${id}lf)`} /></g>
      <path d={TIP} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".5" />
    </g>
  );
}

/** Confetti caught under the flap's edge: the envelope looks full before it's opened. */
function usePeek(host: React.RefObject<HTMLDivElement | null>, bits?: Bits) {
  const key = JSON.stringify(bits ?? null);
  useEffect(() => {
    const c = host.current?.querySelector<HTMLCanvasElement>("[data-closure=peek]");
    if (!bits || !c) return;
    let live = true, draw = () => {};
    const size = new ResizeObserver(() => draw());
    Promise.all([import("./extras/confetti"), import("./extras/kit")]).then(async ([m, k]) => {
      const peek = await m.peeking(bits, k.board(c));
      if (!live) return;
      draw = peek; peek(); size.observe(c);
    }).catch((e) => console.error("confetti", e));
    return () => { live = false; size.disconnect(); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- the key is what it draws
}

export function EnvelopeBack({ env, opener = false, open = false, ref, className = "" }: {
  env: EnvModel;
  /** For the opener: the layers join the page's stacking context (elsewhere they're isolated) and the
   *  envelope draws its own shadow as a layer (a filter around it would trap the layers). */
  opener?: boolean;
  /** Shown already open, lying still: for a picture of the inside. */
  open?: boolean;
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
}) {
  const c = envelopePalette(env.paper);
  const clip = `env${useId().replace(/\W/g, "")}`;
  const edge = { stroke: c.edge, strokeWidth: 0.8, strokeLinejoin: "round" as const };
  const under = env.slots["back-center"];
  const piece = "absolute inset-0 origin-top-left";
  const { closure } = env, sheets = opener && (closure.type === "sticker" || isDrawn(closure)), inside = opener || open;
  const lining = useMade(JSON.stringify(env.lining ?? null), env.lining && inside ? () => import("./extras/lining").then((m) => m.liningPicture(env.lining!)) : null);
  const host = useRef<HTMLDivElement>(null);
  usePeek(host, env.confetti);
  const setRef = (el: HTMLDivElement | null) => { host.current = el; if (typeof ref === "function") ref(el); else if (ref) (ref as React.RefObject<HTMLDivElement | null>).current = el; };

  return (
    <div ref={setRef} data-open={open || undefined} className={`relative aspect-[3/2] w-full ${opener ? "" : "isolate"} ${className}`}>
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
        {lining && <Lined href={lining} id={clip} part="pocket" edge={shade(c.inside, -0.35)} />}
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
        {/* drawn on the room around the envelope like the rest, but they lie within it: never wider than the page */}
        {env.confetti && !open && <div className="absolute inset-0 overflow-clip"><Sheet on="peek" /></div>}
        {under && <SlotItem slot="back-center" item={under} env={env} />}
        {sheets && <Sheet on="pocket" />}
      </div>

      {/* top flap, hinged on the top edge: outer face (with what closes it) + the inside on its back */}
      <div data-env-piece data-env-flap className={piece} style={{ zIndex: open ? LAYER.flapOpen : LAYER.flapClosed, perspective: opener ? 1400 : undefined }}>
        {/* preserve-3d only while this back can open. During a turn-over the inside face's rotateX
            would be its own plane and the wax would settle a frame late. */}
        <div data-env-hinge className={`absolute inset-0 origin-top ${inside ? "[transform-style:preserve-3d]" : ""}`} style={open ? { transform: "rotateX(180deg)" } : undefined}>
          {/* the opening also hides each face by name (reveal.tsx): not every engine honours backface-visibility */}
          <div data-env-outside className="absolute inset-0 [backface-visibility:hidden]" style={open ? { visibility: "hidden" } : undefined}>
            {/* The closure is drawn in this same SVG. Its own element, translate, or filter would be
                composited apart from the paper and slide for a frame at the end of the turn. */}
            <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden={closure.type !== "ticket"}>
              <path d={ENV.flap} fill={c.flap} {...edge} />
              <ClosureStill closure={closure} body={opener} />
            </svg>
            {sheets && <Sheet on="flap" />}
          </div>
          {inside && (/* The back face is turned around its own centre, so its flap is drawn pre-mirrored
              (y → h − y); both flips then compose into a flap hinged on the top edge. */
          <div data-env-inside className="absolute inset-0 [backface-visibility:hidden]" style={{ transform: "rotateX(180deg)", visibility: open ? "visible" : "hidden" }} aria-hidden>
            <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full">
              <defs>
                <linearGradient id={`${clip}fl`} x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor={shade(c.inside, -0.12)} /><stop offset="1" stopColor={shade(c.inside, 0.08)} />
                </linearGradient>
              </defs>
              <path d={ENV.flap} transform={`translate(0 ${ENV.h}) scale(1 -1)`} fill={`url(#${clip}fl)`} {...edge} />
              {lining && <Lined href={lining} id={clip} part="flap" edge={shade(c.inside, -0.35)} />}
            </svg>
            {sheets && closure.type === "zip" && <Sheet on="inside" />}
          </div>)}
        </div>
      </div>

      {/* what comes off when it's opened, over everything */}
      {opener && closure.type !== "none" && (
        <div data-env-piece data-env-closure className={`pointer-events-none ${piece}`} style={{ zIndex: LAYER.closure }}>
          {closure.type === "ticket"
            ? <svg viewBox="0 0 300 200" className="absolute inset-0 h-full w-full overflow-visible"><Ticket view={{ ...closure.text, color: closure.color }} half="stub" /></svg>
            : <Sheet on="top" />}
        </div>
      )}
    </div>
  );
}

/* ───────────── Both faces ───────────── */

/** The envelope with both faces; `side` turns it over with a 3D flip. */
const FACE = "absolute inset-0 [backface-visibility:hidden] transition-[visibility] duration-0 delay-[228ms] motion-reduce:delay-0";
export function EnvelopeFlip({ env, side, className = "", overlay }: { env: EnvModel; side: "front" | "back"; className?: string; overlay?: { front?: ReactNode; back?: ReactNode } }) {
  return (
    <div className={`relative aspect-[3/2] w-full ${className}`} style={{ perspective: 1600 }}>
      <div className="absolute inset-0 transition-transform duration-[650ms] ease-[cubic-bezier(.4,0,.2,1)]"
        style={{ transformStyle: "preserve-3d", transform: side === "back" ? "rotateY(180deg)" : "none" }}>
        {/* a turned-away face is hidden *and* inert: backface-visibility alone still lets it catch taps, and not every engine
            honours it, so each face also goes by name as the envelope is edge-on */}
        <div className={FACE} style={{ visibility: side === "back" ? "hidden" : "visible" }} inert={side === "back"}>
          <EnvelopeFront env={env} />
          {overlay?.front}
        </div>
        <div className={FACE} style={{ transform: "rotateY(180deg)", visibility: side === "front" ? "hidden" : "visible" }} inert={side === "front"}>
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
 * ahead of time), `onOpen` says go. No words say "tap", and nothing moves by itself: the envelope lies still. Once it is
 * turned over, a pointer on it (or the keyboard) makes its closure start to give (a corner, a crack, the stub), and
 * taking it away puts it back as it was.
 */
/** The sealed envelope's name on each side, for whoever can't see it. */
export type OpenerWords = { turn: string; open: string };

export function EnvelopeOpener({ env, startFront, words, onReady, onOpen, onHint, grip, pulled }: {
  env: EnvModel; startFront: boolean; words: OpenerWords; onReady: (envelope: HTMLDivElement) => void; onOpen: () => void;
  /** The closure under a finger (closure/use-closure.ts), once the back shows. */
  grip?: HTMLAttributes<HTMLElement>; pulled?: () => boolean;
  /** The pointer or the keyboard is on the back (true) or has left it (false): the caller, who owns what opens, teases it open and back. */
  onHint: (on: boolean) => void;
}) {
  const [phase, setPhase] = useState<"front" | "flipping" | "back" | "open">(startFront ? "front" : "back");
  const backRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const back = phase === "back" || phase === "open";
  useEffect(() => {
    if (back && backRef.current) onReady(backRef.current);
  }, [back]); // eslint-disable-line react-hooks/exhaustive-deps

  // turned over under the pointer, or with the keyboard: it teases at once, with nothing to move onto it again
  useEffect(() => {
    const el = boxRef.current;
    if (phase === "back" && el && (el.matches(":hover") || el.matches(":focus-visible"))) onHint(true);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const near = (e: React.PointerEvent) => phase === "back" && e.pointerType !== "touch" && onHint(true);
  const away = () => phase === "back" && onHint(false);

  const go = () => {
    if (phase === "front") {
      setPhase("flipping");
      // the flip ends on the back face; swap in the layered (identical) back, closed, and wait for the next tap
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      <div ref={boxRef} role="button" tabIndex={0} {...(phase === "back" ? grip : undefined)} onClick={() => !pulled?.() && go()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go())}
        onPointerEnter={near} onPointerLeave={away} onFocus={(e) => e.currentTarget.matches(":focus-visible") && phase === "back" && onHint(true)} onBlur={away}
        // named by what to do, then what it says (the guest's name on it), so the name matches what's seen
        aria-labelledby={`${uid}-do ${uid}-env`} aria-disabled={phase === "flipping" || phase === "open"}
        className={`w-[min(100%,32rem,56dvh)] rounded-md focus-visible:outline-2 focus-visible:outline-offset-[14px] focus-visible:outline-dashed focus-visible:outline-[var(--over,var(--violet))] ${phase === "open" ? "" : phase === "back" && grip ? "cursor-grab touch-none select-none active:cursor-grabbing" : "cursor-pointer"}`}>
        {/* polite: a screen reader hears the second step after the first */}
        <span id={`${uid}-do`} aria-live="polite" className="sr-only">{phase === "front" || phase === "flipping" ? words.turn : words.open}</span>
        <div id={`${uid}-env`}>
          {back
            ? <EnvelopeBack ref={backRef} env={env} opener />
            : <EnvelopeFlip env={env} side={phase === "flipping" ? "back" : "front"} />}
        </div>
      </div>
    </div>
  );
}
