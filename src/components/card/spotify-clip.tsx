"use client";

import { useEffect, useRef } from "react";
import { PREVIEW_MS, clipOf } from "@/lib/music";

/**
 * A Spotify song that plays only a part: Spotify's own player, driven by its iFrame API
 * (https://developer.spotify.com/documentation/embeds/references/iframe-api). When the guest presses play it jumps to
 * `start`, and pauses at `end`, ready to play the part again. Only when Spotify plays the whole song (a listener signed
 * in, in this browser): its ~30 s preview, which everyone else hears, has its own seconds, so it is left as it is.
 */
type Update = { data: { position: number; duration: number; isPaused: boolean } };
type Controller = { addListener: (e: string, f: (u: Update) => void) => void; seek: (s: number) => void; pause: () => void; destroy?: () => void };
type Api = { createController: (el: HTMLElement, o: { uri: string; width: string; height: number }, cb: (c: Controller) => void) => void };

let api: Promise<Api> | null = null;
function loadApi(): Promise<Api> {
  return (api ??= new Promise((resolve) => {
    (window as unknown as { onSpotifyIframeApiReady: (a: Api) => void }).onSpotifyIframeApiReady = resolve;
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    document.body.appendChild(s);
  }));
}

export function SpotifyClip({ uri, start, end, title }: { uri: string; start?: number; end?: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const part = clipOf({ start, end });
    const host = box.current;
    if (!host || !part) return;
    let gone = false, controller: Controller | null = null;
    const el = document.createElement("div");
    host.replaceChildren(el);
    loadApi().then((a) => {
      if (gone) return;
      a.createController(el, { uri, width: "100%", height: 152 }, (c) => {
        controller = c;
        host.querySelector("iframe")?.setAttribute("title", title);
        let inPart = false;
        c.addListener("playback_update", ({ data: d }) => {
          // only debugging: the moment Spotify says it is at, for the tests that compare
          (window as unknown as { spotifyAt?: unknown[] }).spotifyAt?.push([Math.round(performance.now()), d.position, d.duration, d.isPaused]);
          if (d.isPaused || !d.duration || d.duration <= PREVIEW_MS) return;
          const at = d.position / 1000;
          if (!inPart) { inPart = true; if (Math.abs(at - part.start) > 1.5) c.seek(part.start); return; }
          if (part.end && at >= part.end) { inPart = false; c.pause(); c.seek(part.start); }
        });
      });
    });
    return () => { gone = true; controller?.destroy?.(); host.replaceChildren(); };
  }, [uri, start, end, title]);
  return <div ref={box} data-spotify-clip className="no-print h-[152px] w-full overflow-hidden rounded-xl [&_iframe]:rounded-xl" />;
}
