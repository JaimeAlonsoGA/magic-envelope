"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useRef, useState, type CSSProperties } from "react";
import { hostOf } from "@/lib/actions";
import { val } from "@/lib/fields";
import { useFlash } from "@/lib/hooks";
import { displayImageSrc } from "@/lib/media";
import type { BlockOf, Lang } from "@/lib/model";
import { copy, haptic } from "@/lib/native";
import { CONTENT_TEXT } from "@/lib/ui-content";
import { Actions } from "../actions";
import { Glyphs } from "./blocks";
import { VideoPlayer } from "./video";

type Action = { className: string; style: CSSProperties };

/** Where the sparks go when it opens. */
const SPARKS = [[-70, -40], [-46, -78], [0, -92], [48, -76], [72, -36], [-82, 6], [84, 10], [-30, -60], [30, -58]];

/**
 * Something the host hid for the guest: a wrapped present, in the letter's accent with a ribbon in its paper. A tap
 * takes the lid off and what's inside rises out of it. In an image of the letter it stays wrapped.
 */
export function Surprise({ b, flat, lang, action }: { b: BlockOf<"surprise">; flat: boolean; lang: Lang; action: Action }) {
  const g = CONTENT_TEXT[lang].guest;
  const [state, setState] = useState<"closed" | "opening" | "open">("closed");
  const inside = useRef<HTMLDivElement>(null);
  const open = () => {
    if (state !== "closed") return;
    haptic("success");
    setState("opening");
    const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      setState("open");
      requestAnimationFrame(() => inside.current?.focus({ preventScroll: true }));
    }, quiet ? 0 : 640);
  };

  if (state === "open")
    return (
      <div ref={inside} tabIndex={-1} className="rise space-y-4 text-center outline-none" data-surprise="open">
        {b.text.trim() && <p className="text-balance" style={{ fontFamily: "var(--c-sub)", color: "var(--c-accent)", fontSize: "calc(1.45rem * var(--c-sub-scale))" }}>{b.text.trim()}</p>}
        <Inside b={b} lang={lang} action={action} />
      </div>
    );

  const emoji = b.icon && b.icon !== "gift" ? b.icon.trim() : "";
  const motion = state === "opening" ? "gift-box" : flat ? "" : "gift-nudge";
  const box = (
    <span className="relative mx-auto block h-36 w-44 transition-transform duration-200 group-hover:-rotate-2">
      {emoji ? (
        // the sender's own icon: big, with the present's same moves
        <span aria-hidden data-icon={emoji} className={`absolute inset-0 grid place-items-center text-[6rem] leading-none [&_img]:h-[6rem] [&_img]:w-[6rem] ${motion}`}>
          <Glyphs text={emoji} flat={flat} />
        </span>
      ) : (
      <svg viewBox="0 0 120 100" className={`absolute inset-0 h-full w-full overflow-visible ${motion}`} aria-hidden>
        <rect x="12" y="42" width="96" height="54" rx="4" fill="var(--c-accent)" />
        <rect x="12" y="42" width="96" height="10" fill="#000" opacity=".12" />
        <rect x="53" y="42" width="14" height="54" fill="var(--c-paper)" opacity=".92" />
        <g className={state === "opening" ? "gift-lid" : ""}>
          <rect x="6" y="28" width="108" height="18" rx="4" fill="var(--c-accent)" />
          <rect x="6" y="28" width="108" height="18" rx="4" fill="#fff" opacity=".12" />
          <rect x="53" y="28" width="14" height="18" fill="var(--c-paper)" />
          {/* the bow: two loops and their tails */}
          <path d="M60 28C50 10 32 12 36 22c3 7 16 7 24 6Z" fill="var(--c-paper)" stroke="var(--c-accent)" strokeOpacity=".35" strokeWidth="1.2" />
          <path d="M60 28C70 10 88 12 84 22c-3 7-16 7-24 6Z" fill="var(--c-paper)" stroke="var(--c-accent)" strokeOpacity=".35" strokeWidth="1.2" />
          <circle cx="60" cy="27" r="4.5" fill="var(--c-paper)" stroke="var(--c-accent)" strokeOpacity=".35" strokeWidth="1.2" />
        </g>
      </svg>
      )}
      {state === "opening" && SPARKS.map(([dx, dy], i) => (
        <span key={i} aria-hidden className="gift-spark absolute left-1/2 top-[38%] -ml-1 h-2 w-2 rotate-45 rounded-[2px]"
          style={{ "--dx": `${dx}px`, "--dy": `${dy}px`, background: i % 2 ? "var(--c-accent)" : "var(--c-ink)", animationDelay: `${(i % 3) * 40}ms` } as CSSProperties} />
      ))}
    </span>
  );
  const words = (
    <>
      <span className="mt-3 block text-balance" style={{ fontFamily: "var(--c-sub)", color: "var(--c-accent)", fontSize: "calc(1.45rem * var(--c-sub-scale))" }}>{g.surprise}</span>
      {/* on the letter the box asks to be opened by itself; an image can't open, so it says where */}
      {flat && <span className="mt-1 block text-sm opacity-75" style={{ fontFamily: "var(--c-body)" }}>{g.onLink}</span>}
    </>
  );
  if (flat) return <div className="text-center" data-surprise="flat">{box}{words}</div>;
  return (
    <button type="button" onClick={open} aria-label={g.openIt} aria-expanded={false} data-surprise={state}
      className="group block w-full rounded-xl py-2 text-center transition-transform active:scale-[.98] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4">
      {box}{words}
    </button>
  );
}

function Inside({ b, lang, action }: { b: BlockOf<"surprise">; lang: Lang; action: Action }) {
  const g = CONTENT_TEXT[lang].guest;
  const [ok, flash] = useFlash();
  if (b.content === "code") {
    const code = b.code.trim();
    return (
      <div className="space-y-3">
        <p className="mx-auto w-fit max-w-full break-all rounded-lg border-2 border-dashed px-5 py-3 font-mono text-[1.6rem] font-bold tracking-[.12em]"
          style={{ borderColor: "var(--c-accent)", color: "var(--c-ink)", background: "color-mix(in srgb, var(--c-accent) 8%, transparent)" }} data-code>{code}</p>
        <Actions column>
          <button type="button" {...action} onClick={() => { haptic(); void copy(code).then((y) => y && flash()); }}>
            {ok ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}{ok ? g.copied : g.copy}
          </button>
        </Actions>
        <span role="status" className="sr-only">{ok ? g.copied : ""}</span>
      </div>
    );
  }
  if (b.content === "link") {
    const href = val("url", b.href)!;
    return <Actions column><a href={href} target="_blank" rel="noopener noreferrer" {...action} onClick={() => haptic()}><ExternalLink size={16} aria-hidden /><span className="min-w-0">{hostOf(href)}</span></a></Actions>;
  }
  if (b.content === "image")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={displayImageSrc(val("url", b.src)!)} alt="" className="mx-auto max-h-[70vh] w-full rounded-[10px] object-cover shadow-[0_14px_32px_-14px_rgb(0_0_0/.5)]" />;
  return <VideoPlayer src={b.src} poster={b.poster} autoplay={false} flat={false} lang={lang} />;
}
