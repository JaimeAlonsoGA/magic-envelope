/**
 * Videos on a letter: a file uploaded here, or a YouTube or Vimeo link. Everything that draws or checks one asks here
 * what an address is, so an address we can't play is simply nothing (the block stays empty).
 */
import { isOwnImage } from "./media";

/** Uploaded videos: what a phone records in a few seconds, as the upload takes it. Longer ones go on YouTube or Vimeo. */
export const VIDEO_MAX_BYTES = 4 * 1024 * 1024;
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const isVideoName = (name: string) => /\.(mp4|webm|mov)$/i.test(name);

export type VideoSource =
  | { kind: "file"; src: string }
  | { kind: "youtube"; id: string }
  | { kind: "vimeo"; id: string };

export function videoSource(raw: string | undefined): VideoSource | null {
  const s = raw?.trim() ?? "";
  if (!s) return null;
  if (isOwnImage(s)) return isVideoName(s.split(/[?#]/)[0]) ? { kind: "file", src: s.startsWith("/") ? s : new URL(s).pathname } : null;
  let u: URL;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www|m)\./, "");
  const yt = /^[\w-]{11}$/;
  if (host === "youtu.be") { const id = u.pathname.slice(1).split("/")[0]; return yt.test(id) ? { kind: "youtube", id } : null; }
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1] ?? "";
    return yt.test(id) ? { kind: "youtube", id } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = u.pathname.match(/(?:^|\/)(\d{6,12})(?:\/|$)/)?.[1];
    return id ? { kind: "vimeo", id } : null;
  }
  return null;
}

/** The player, for links. Muted autoplay is the only kind a browser allows. */
export function videoEmbed(v: Exclude<VideoSource, { kind: "file" }>, autoplay: boolean) {
  if (v.kind === "youtube")
    return `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&playsinline=1${autoplay ? `&autoplay=1&mute=1&loop=1&playlist=${v.id}` : "&autoplay=1"}`;
  return `https://player.vimeo.com/video/${v.id}?dnt=1${autoplay ? "&autoplay=1&muted=1&loop=1" : "&autoplay=1"}`;
}

/** A still for a link, when there is one to be had without asking anybody (YouTube has; Vimeo needs an API call). */
export const videoThumb = (v: VideoSource) => (v.kind === "youtube" ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : null);
