import { draftsKept } from "../drafts";
import { isNative } from "../native";

/**
 * Going to Google and coming back. The page is left for a moment, so where they were and what they were saving is
 * written down here first, under the random name of that trip. It holds nothing secret: the server only finishes a
 * trip for the browser that began it, whatever is written here.
 */
export type Place = "after" | "dialog";
export type Trip = { place: Place; /** Drafts they said are theirs: they go in with them. */ join: string[]; /** They were in, showing it's them, to go on to this. */ again?: string };
export type Back = Trip & { state: string; /** The page they are on. */ path: string; /** They changed their mind at Google. */ no: boolean };

const KEY = "me:google", LIFE = 15 * 60_000;
type Kept = Record<string, Trip & { at: number }>;
function kept(): Kept {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Kept).filter(([, t]) => Date.now() - t.at < LIFE));
  } catch { return {}; }
}
/** False if this browser can't keep things: leaving the page would lose them. */
export function remember(state: string, trip: Trip): boolean {
  try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), [state]: { ...trip, at: Date.now() } })); } catch { return false; }
  return draftsKept();
}

/** If this page opened on the way back from Google: the trip. Only once, and it leaves no trace in the address. */
export function arrived(): Back | null {
  const m = /^#google=([\w-]{43})(\.no)?$/.exec(location.hash);
  if (!m) return null;
  history.replaceState(history.state, "", location.pathname + location.search);
  const all = kept(), trip = all[m[1]];
  delete all[m[1]];
  try { if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all)); else localStorage.removeItem(KEY); } catch {}
  return trip ? { place: trip.place, join: trip.join, again: trip.again, state: m[1], path: location.pathname, no: !!m[2] } : null;
}

/**
 * The browsers inside WhatsApp, Instagram and other apps. Google refuses to sign anybody in there, so it isn't
 * offered. Most say who they are; on iPhone, whatever isn't a browser leaves out "Safari"; on Android they say "wv".
 */
export function insideApp(ua = navigator.userAgent): boolean {
  return /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Messenger|Threads|Barcelona|\bLine\/|MicroMessenger|Twitter|TikTok|musical_ly|Bytedance|trill_|Snapchat|Pinterest|LinkedInApp|Telegram|Discord|KAKAOTALK|\bwv\)/i.test(ua)
    || (/\((iPhone|iPad|iPod|Macintosh)/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua))
    || (typeof window !== "undefined" && ("TelegramWebviewProxy" in window || "TelegramWebview" in window));
}
export const canGoogle = () => typeof window !== "undefined" && !isNative() && !insideApp();
