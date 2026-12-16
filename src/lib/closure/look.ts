/** From what a letter stores to what is drawn: its own colours where it says none, and the old wax seals. */
import { contrast, luminance, shade } from "../color";
import { parseSeal, type SealIcon, type SealShape } from "../craft";
import { EMOJI, type Art as Stored, type Closure, type Emoji, type Finish } from "./model";

/** What can be pressed or printed. The last three only come from the first seals. */
export type Art = Exclude<Stored, { type: "emoji" }> | { type: "emoji"; emoji: (typeof EMOJI)[Emoji] }
  | { type: "mark"; icon: SealIcon } | { type: "couple"; a: string; b: string } | { type: "blank" };
export type Look = { art: Art; finish: Finish; tint: string; shape?: SealShape };

/** What closes an envelope, resolved. */
export type Closing = { type: "none" } | { type: "ticket"; color: string } | { type: "sticker"; look: Look };

type Colours = { accent: string; wax: string; ink: string; envelope: string };
export const GOLD = "#c9a13b", SILVER = "#b9bcc4";

/** The first of these that stands out on `on`, or the one that does most. */
const clear = (on: string, enough: number, ...from: string[]) => from.find((c) => contrast(c, on) >= enough) ?? from.reduce((a, b) => (contrast(b, on) > contrast(a, on) ? b : a));

export function closing(card: { closure?: Closure; seal: string; sealShape: SealShape }, s: Colours): Closing {
  const c = card.closure;
  if (!c) {
    const mark = parseSeal(card.seal);
    if (mark.kind === "none") return { type: "none" };
    const art: Art = mark.kind === "icon" ? { type: "mark", icon: mark.icon } : mark.kind === "couple" ? { type: "couple", a: mark.a, b: mark.b }
      : mark.kind === "initials" && mark.text ? { type: "text", text: mark.text } : { type: "blank" };
    return { type: "sticker", look: { art, finish: "wax", tint: s.wax, shape: card.sealShape } };
  }
  if (c.type === "none") return c;
  if (c.type === "ticket") return { type: "ticket", color: c.color ?? clear(s.envelope, 2.2, s.accent, s.wax, shade(s.envelope, luminance(s.envelope) > 0.3 ? -0.7 : 0.7)) };
  const tint = c.color ?? (c.finish === "metal" ? GOLD : c.finish === "wax" ? s.wax : clear("#ffffff", 3, s.accent, s.wax, s.ink, "#1e1e1e"));
  const art: Art = c.art.type === "emoji" ? { type: "emoji", emoji: EMOJI[c.art.emoji] } : c.art;
  return { type: "sticker", look: { art, finish: c.finish, tint: shade(tint, 0) } };
}

/** Where each material lies on the 300×200 envelope: the middle of its picture, and how large that is. */
export const placeOf = (look: Look) => (look.finish === "wax" ? { x: 150, y: 113, size: 96 } : { x: 150, y: 108, size: look.finish === "metal" ? 92 : 112 });

/** Names one drawing, so a picture can be kept for good under it (cyrb53). Raise DRAWN when the engine changes how things look. */
const DRAWN = 1;
export function lookKey(look: Look) {
  const s = `${DRAWN}${JSON.stringify(look)}`;
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
