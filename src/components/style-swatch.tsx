"use client";

import type { CSSProperties } from "react";
import { RADIUS, styleVars, type Resolved } from "@/lib/styles";
import { FrameLayer, TextureLayer } from "./card/frame";

/**
 * A small sheet of a style's paper with its type and colors: used by the wizard and the Style panel.
 * A picture of the style, not text to read (the button around it carries the style's name).
 */
export function StyleSwatch({ s, sample = "Aa", className = "" }: { s: Resolved; sample?: string; className?: string }) {
  const { background, ...vars } = styleVars(s) as CSSProperties & { background: string };
  return (
    <div aria-hidden style={vars} className={`relative flex items-center justify-center overflow-hidden rounded-[6px] shadow-[0_1px_2px_rgb(0_0_0/.1),0_8px_20px_-10px_rgb(0_0_0/.35)] ${className}`}>
      {/* its real paper and frame, small */}
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]"><div className={`relative h-full w-full overflow-hidden [zoom:.5] ${RADIUS[s.frame]}`} style={{ background }}><TextureLayer texture={s.texture} /><FrameLayer frame={s.frame} /></div></div>
      <span className="relative leading-none"
        style={{ fontFamily: "var(--c-head)", color: "var(--c-accent)", fontWeight: "var(--c-head-weight)", letterSpacing: "var(--c-head-tracking)", textTransform: "var(--c-head-case)" as "none", fontSize: "calc(1.6em * var(--c-head-scale))" }}>
        {sample}
      </span>
    </div>
  );
}
