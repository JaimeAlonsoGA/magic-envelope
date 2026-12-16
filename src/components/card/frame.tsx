import type { CSSProperties } from "react";
import type { Frame, Texture } from "@/lib/styles";

/** Paper texture overlays. Static, subtle, and never interactive. */
export function TextureLayer({ texture }: { texture: Texture }) {
  if (texture === "none") return null;
  const cls = { parchment: "tex-parchment", dots: "tex-dots opacity-[.06]", grain: "tex-grain opacity-[.08]", scanlines: "tex-scanlines opacity-[.18]" }[texture];
  return <div className={`pointer-events-none absolute inset-0 rounded-[inherit] ${cls}`} aria-hidden />;
}

const CORNERS = ["left-0 top-0", "right-0 top-0 rotate-90", "bottom-0 right-0 rotate-180", "bottom-0 left-0 -rotate-90"];
const sides = (px: number, background: string, h = "0 0", v = "0 0"): [string, CSSProperties][] => [
  ["inset-x-0 top-0", { height: px, background, backgroundPosition: h }], ["inset-x-0 bottom-0", { height: px, background, backgroundPosition: h }],
  ["inset-y-0 left-0", { width: px, background, backgroundPosition: v }], ["inset-y-0 right-0", { width: px, background, backgroundPosition: v }],
];

/**
 * The letter's frame, drawn from style tokens. Letters never use the app's hand-drawn outline. Plain boxes and
 * gradients only (no masks, no SVG, no pictures), so downloads draw the same in every browser.
 */
export function FrameLayer({ frame }: { frame: Frame }) {
  const inset = "pointer-events-none absolute inset-3 sm:inset-4";
  const full = "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]";
  switch (frame) {
    case "ornate": {
      const lozenge = "absolute h-[7px] w-[7px] rotate-45 -translate-x-1/2 -translate-y-1/2 bg-[var(--c-accent)]";
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 rounded-[2px] border border-[var(--c-accent)] opacity-80" />
          <div className="absolute inset-[4px] rounded-[1px] border-[0.5px] border-[var(--c-accent)] opacity-50" />
          <span className={`${lozenge} left-0 top-0`} /><span className={`${lozenge} left-full top-0`} />
          <span className={`${lozenge} left-0 top-full`} /><span className={`${lozenge} left-full top-full`} />
        </div>
      );
    }
    case "rule":
      return <div className={`${inset} rounded-[2px] border border-[var(--c-accent)] opacity-60`} aria-hidden />;
    case "glow":
      return <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgb(255_255_255/.08)] ring-1 ring-inset ring-white/10" aria-hidden />;
    case "pixel":
      return <div className={`${inset} rounded-[4px] border-4 border-[var(--c-ink)] shadow-[inset_0_0_0_4px_var(--c-paper),inset_0_0_0_6px_var(--c-accent)]`} aria-hidden />;
    case "groovy":
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 rounded-[30px] border-4 border-[var(--c-accent)]" />
          <div className="absolute inset-[9px] rounded-[22px] border-2 border-[var(--c-wax)]" />
        </div>
      );
    case "window": // a terminal's title bar
      return (
        <div className={`${full} border border-[color-mix(in_srgb,var(--c-ink)_30%,transparent)]`} aria-hidden>
          <div className="flex h-8 items-center gap-2 bg-[color-mix(in_srgb,var(--c-ink)_14%,transparent)] px-4">
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="h-3 w-3 rounded-full" style={{ background: c }} />)}
          </div>
        </div>
      );
    case "draft": // a technical drawing: a thin sheet line, a mark in each corner
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 border border-[var(--c-accent)] opacity-70" />
          {CORNERS.map((c) => (
            <span key={c} className={`absolute h-7 w-7 ${c}`}>
              <span className="absolute left-2 top-2 h-5 w-px bg-[var(--c-accent)]" /><span className="absolute left-2 top-2 h-px w-5 bg-[var(--c-accent)]" />
            </span>
          ))}
        </div>
      );
    case "badge": // a name badge: the band and the slot for the lanyard
      return (
        <div className={full} aria-hidden>
          <div className="flex h-10 items-center justify-center bg-[var(--c-accent)]"><span className="h-3 w-16 rounded-full bg-[var(--c-paper)] shadow-[inset_0_1px_2px_rgb(0_0_0/.35)]" /></div>
          <div className="absolute inset-x-0 bottom-0 h-4 bg-[var(--c-wax)]" />
        </div>
      );
    case "ticket": // scooped corners and a bar code
      return (
        <div className={`${inset} overflow-hidden`} aria-hidden>
          <div className="absolute inset-0 border-[3px] border-[var(--c-ink)]" />
          {["-left-5 -top-5", "-right-5 -top-5", "-bottom-5 -left-5", "-bottom-5 -right-5"].map((c) => <span key={c} className={`absolute h-10 w-10 rounded-full border-[3px] border-[var(--c-ink)] bg-[var(--c-paper)] ${c}`} />)}
          <span className="absolute bottom-[9px] left-1/2 h-5 w-32 -translate-x-1/2" style={{ background: "repeating-linear-gradient(90deg, var(--c-ink) 0 2px, transparent 2px 5px, var(--c-ink) 5px 9px, transparent 9px 11px, var(--c-ink) 11px 12px, transparent 12px 16px)" }} />
        </div>
      );
    case "airmail":
      return (
        <div className={full} aria-hidden>
          <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(-45deg, #c1272d 0 14px, #fffdf6 14px 24px, #24478f 24px 38px, #fffdf6 38px 48px)" }} />
          <div className="absolute inset-[11px] bg-[var(--c-paper)]" />
        </div>
      );
    case "stitch":
      return <div className={`${inset} rounded-[10px] border-[3px] border-dashed border-[#fff6e6]`} aria-hidden />;
    case "label": // a paper label on a patterned cloth
      return <div className="pointer-events-none absolute inset-[18px] rounded-[18px] bg-[var(--c-paper)] shadow-[inset_0_0_0_5px_var(--c-paper),inset_0_0_0_7px_var(--c-accent)] sm:inset-6" aria-hidden />;
    case "double":
      return <div className={`${inset} border-[7px] border-double border-[var(--c-ink)]`} aria-hidden />;
    case "heavy": // black-letter print: a thick rule, a thin one, squares in the corners
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 border-[5px] border-[var(--c-ink)]" /><div className="absolute inset-[9px] border border-[var(--c-ink)]" />
          {["left-0 top-0", "right-0 top-0", "bottom-0 left-0", "bottom-0 right-0"].map((c) => <span key={c} className={`absolute h-[18px] w-[18px] bg-[var(--c-accent)] ring-[3px] ring-inset ring-[var(--c-ink)] ${c}`} />)}
        </div>
      );
    case "comic":
      return <div className={`${inset} border-[5px] border-[var(--c-ink)] shadow-[inset_0_0_0_4px_#fff]`} aria-hidden />;
    case "bulbs": // a theatre marquee
      return <div className={`${inset} rounded-[14px] border-[9px] border-dotted border-[var(--c-accent)]`} aria-hidden />;
    case "lights": // fairy lights, a colour per side
      return <div className={`${inset} rounded-[14px] border-[8px] border-dotted`} style={{ borderColor: "#ff5d52 #ffcf5c #6ec8ff #ff9ed2" }} aria-hidden />;
    case "tile": // a band of glazed tiles
      return (
        <div className={full} aria-hidden>
          {sides(22, "radial-gradient(circle at 50% 50%, #fff 0 2.5px, #1c4fa0 2.6px 6px, transparent 6.2px) 0 0 / 22px 22px, radial-gradient(circle at 0 0, #1c4fa0 0 6px, #fff 6.2px 8px, transparent 8.2px) 0 0 / 22px 22px, radial-gradient(circle at 100% 100%, #1c4fa0 0 6px, #fff 6.2px 8px, transparent 8.2px) 0 0 / 22px 22px, #a9c8ee").map(([c, style]) => <span key={c} className={`absolute ${c}`} style={style} />)}
          <div className="absolute inset-[22px] border-2 border-[#1c4fa0]" />
        </div>
      );
    case "fan": // quarter fans in the corners
      return (
        <div className={inset} aria-hidden>
          <div className="absolute inset-0 border border-[var(--c-accent)] opacity-60" />
          {CORNERS.map((c) => <span key={c} className={`absolute h-11 w-11 ${c}`} style={{ background: "repeating-radial-gradient(circle at 0 0, transparent 0 6px, var(--c-accent) 6.5px 7.5px, transparent 8px 9px)", clipPath: "circle(44px at 0 0)" }} />)}
        </div>
      );
    case "band": // a magazine's spine
      return <div className={full} aria-hidden><div className="absolute inset-x-0 top-0 h-6 bg-[var(--c-ink)]" /><div className="absolute inset-x-0 bottom-0 h-1.5 bg-[var(--c-ink)]" /></div>;
    case "none":
    case "soft": // shape only (rounded corners), no lines
      return null;
  }
}
