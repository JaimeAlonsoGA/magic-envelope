/**
 * A part of a song: from `start` to `end`, in seconds from the beginning. YouTube's player takes both and keeps to
 * them for everyone (https://developers.google.com/youtube/player_parameters: start, end). Spotify's is told through
 * its iFrame API (card/spotify-clip.tsx), and keeps to them only for a listener signed in to Spotify in that browser:
 * anyone else hears Spotify's own preview of about 30 s, whose seconds are not the song's, so it plays as it is.
 * SoundCloud and Apple Music play the song from the start.
 */

/** How long a part is when the writer only says where it starts. A chorus fits. */
export const CLIP_SECONDS = 30;

/** A YouTube link (youtube.com, youtu.be, music.youtube.com): the only kind that can play a part. */
export function youtubeId(href: string): string | null {
  let u: URL;
  try { u = new URL(href.trim()); } catch { return null; }
  const host = u.hostname.replace(/^(www|m)\./, "");
  const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0]
    : host === "youtube.com" || host === "music.youtube.com" ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1] ?? ""
    : "";
  return /^[\w-]{11}$/.test(id) ? id : null;
}
/** A Spotify track or episode, as the iFrame API names it (spotify:track:…), or null. Albums and playlists aren't one song. */
export function spotifyUri(href: string): string | null {
  let u: URL;
  try { u = new URL(href.trim()); } catch { return null; }
  if (u.hostname !== "open.spotify.com") return null;
  const m = u.pathname.replace(/^\/intl-[\w-]+/, "").match(/^\/(track|episode)\/([A-Za-z0-9]{22})(?:\/|$)/);
  return m ? `spotify:${m[1]}:${m[2]}` : null;
}
export const canClip = (href: string) => !!youtubeId(href) || !!spotifyUri(href);
/** A Spotify preview is about 30 s; a song longer than this is the whole song, whose seconds are the writer's. */
export const PREVIEW_MS = 31_000;

/** The moment a shared link starts at (YouTube's "Start at": ?t=45, ?t=1m30s, &start=90), or null. */
export function linkStart(href: string): number | null {
  let u: URL;
  try { u = new URL(href.trim()); } catch { return null; }
  const t = u.searchParams.get("t") ?? u.searchParams.get("start");
  if (!t) return null;
  if (/^\d+s?$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!m || !t) return null;
  const s = (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + (+(m[3] ?? 0));
  return s > 0 ? s : null;
}

/** 0:45, 1:15, 1:02:03. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** What a person types for a moment: "45", "0:45", "1:15", "1.15", "1:02:03". Null when it isn't one. */
export function readClock(text: string): number | null {
  const s = text.trim().replace(/[.,'’]/g, ":");
  if (!/^\d{1,3}(:\d{1,2}){0,2}$/.test(s)) return null;
  const parts = s.split(":").map(Number);
  if (parts.slice(1).some((p) => p > 59)) return null;
  return parts.reduce((a, p) => a * 60 + p, 0);
}

/** The part that plays, when there is a sensible one: a start, and an end after it (or none, to the song's end). */
export function clipOf(b: { start?: number; end?: number }): { start: number; end?: number } | null {
  const start = b.start ?? 0, end = b.end && b.end > start ? b.end : undefined;
  return start > 0 || end ? { start, end } : null;
}
