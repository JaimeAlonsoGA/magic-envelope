"use client";

import { Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { val } from "@/lib/fields";
import { displayImageSrc } from "@/lib/media";
import type { Lang } from "@/lib/model";
import { CONTENT_TEXT } from "@/lib/ui-content";
import { videoEmbed, videoSound, videoSource, videoThumb } from "@/lib/video";

function PlayMark() {
  return (
    <span aria-hidden className="grid h-16 w-16 place-items-center rounded-full shadow-[0_6px_18px_rgb(0_0_0/.35)]" style={{ background: "var(--c-accent)", color: "var(--c-on-accent)" }}>
      <Play size={28} className="translate-x-[2px]" fill="currentColor" />
    </span>
  );
}

/** The only thing on a video that plays by itself: a small speaker, crossed out while it is silent. */
function SoundButton({ muted, onClick, lang }: { muted: boolean; onClick: () => void; lang: Lang }) {
  const g = CONTENT_TEXT[lang].guest;
  return (
    <button type="button" onClick={onClick} aria-label={muted ? g.sound : g.mute} aria-pressed={!muted} data-sound
      className="absolute bottom-1 right-1 grid h-10 w-10 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-white">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm">
        {muted ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
      </span>
    </button>
  );
}

/** Wants less movement: nothing plays by itself. */
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A video on the letter, framed like a print on the paper: a thin mat in the paper's own light, round corners and a
 * soft shadow, so it sits on every style. Before it plays it shows its still and one big button in the letter's accent.
 * `autoplay` plays it muted and looping (the only way a browser allows), with nothing on it but a small speaker for the sound. In an image of the
 * letter it is the still with the play mark on it.
 */
export function VideoPlayer({ src, poster, autoplay, flat, lang }: { src: string; poster?: string; autoplay: boolean; flat: boolean; lang: Lang }) {
  const g = CONTENT_TEXT[lang].guest;
  const v = videoSource(src)!;
  const thumb = v.kind === "file" ? val("url", poster) : videoThumb(v);
  const still_ = thumb ? displayImageSrc(thumb) : undefined;
  const [playing, setPlaying] = useState(false);
  const [moving, setMoving] = useState(false); // autoplay, once we know motion is welcome
  const [muted, setMuted] = useState(true);
  const ref = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // decided once on this screen: the server can't know whether motion is welcome
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (autoplay && !flat && !still()) setMoving(true); }, [autoplay, flat]);
  useEffect(() => { if (moving) void ref.current?.play().catch(() => {}); }, [moving]);

  const mat = "relative mx-auto w-full overflow-hidden rounded-[10px] bg-[color-mix(in_srgb,var(--c-paper)_70%,white)] p-1.5 shadow-[0_1px_2px_rgb(0_0_0/.12),0_14px_32px_-14px_rgb(0_0_0/.5)] ring-1 ring-[color-mix(in_srgb,var(--c-ink)_10%,transparent)]";
  const screen = "relative overflow-hidden rounded-[6px] bg-black";
  if (flat) {
    return (
      <figure className={mat} data-video="flat">
        <div className={`${screen} grid aspect-video place-items-center`} style={still_ ? undefined : { background: "color-mix(in srgb, var(--c-ink) 8%, transparent)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {still_ && <img src={still_} alt="" crossOrigin="anonymous" className="absolute inset-0 h-full w-full object-cover" />}
          <span className="relative"><PlayMark /></span>
        </div>
        {v.kind !== "file" && <figcaption className="pt-1.5 text-center text-sm opacity-75">{v.kind === "youtube" ? `youtu.be/${v.id}` : `vimeo.com/${v.id}`}</figcaption>}
      </figure>
    );
  }

  if (v.kind === "file") {
    const play = () => {
      const el = ref.current;
      if (!el) return;
      setPlaying(true);
      el.muted = false;
      setMuted(false);
      void el.play().catch(() => {});
    };
    return (
      <figure className={`${mat} no-print w-fit max-w-full`} data-video="file">
        <div className={screen}>
          <video ref={ref} src={v.src} poster={still_} playsInline preload="metadata" loop={moving} autoPlay={moving} muted={muted}
            controls={playing} aria-label={g.video} onPlay={() => setPlaying((p) => p || !moving)}
            className="mx-auto block max-h-[min(70vh,34rem)] w-auto max-w-full" />
          {!playing && !moving && (
            <button type="button" onClick={play} aria-label={g.play} className="absolute inset-0 grid place-items-center transition-transform active:scale-[.97] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-[-6px] focus-visible:outline-white">
              <PlayMark />
            </button>
          )}
          {moving && !playing && <SoundButton lang={lang} muted={muted} onClick={() => { const el = ref.current; if (!el) return; el.muted = !muted; setMuted(!muted); }} />}
        </div>
      </figure>
    );
  }

  // a link: the player is only loaded once it's wanted, so a letter with a video opens as fast as one without
  const live = playing || moving;
  return (
    <figure className={`${mat} no-print`} data-video={v.kind}>
      <div className={`${screen} aspect-video`}>
        {live ? (
          <iframe ref={frame} src={videoEmbed(v, moving && !playing)} title={g.video} className="absolute inset-0 h-full w-full border-0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label={g.play} className="absolute inset-0 grid place-items-center transition-transform active:scale-[.97] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-[-6px] focus-visible:outline-white"
            style={still_ ? undefined : { background: "color-mix(in srgb, var(--c-accent) 30%, #111)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {still_ && <img src={still_} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <span className="relative"><PlayMark /></span>
          </button>
        )}
        {moving && !playing && <SoundButton lang={lang} muted={muted} onClick={() => { videoSound(frame.current, v, muted); setMuted(!muted); }} />}
      </div>
    </figure>
  );
}
