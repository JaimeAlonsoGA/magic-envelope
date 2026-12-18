/** From what a letter stores to what is drawn: its own colours where it says none, and the old wax seals. */
import { contrast, luminance, shade } from "../color";
import { parseSeal, type SealIcon, type SealShape } from "../craft";
import { dressOf, METAL_TINT } from "../extras/dress";
import type { Scratch } from "../extras/model";
import type { Kind } from "../model";
import type { Resolved } from "../styles";
import { EMOJI, type Art as Stored, type Cloth, type Closure, type Emoji, type Finish, type ZipMetal } from "./model";

/** What can be pressed or printed. The last three only come from the first seals. */
export type Art = Exclude<Stored, { type: "emoji" }> | { type: "emoji"; emoji: (typeof EMOJI)[Emoji] }
  | { type: "mark"; icon: SealIcon } | { type: "couple"; a: string; b: string } | { type: "blank" };
export type Look = { art: Art; finish: Finish; tint: string; shape?: SealShape };

/** What closes an envelope, resolved. A zip's charms are stickers, drawn like one. */
export type Closing = { type: "none" } | { type: "ticket"; color: string } | { type: "sticker"; look: Look }
  | { type: "zip"; tape: string; metal: ZipMetal; charms: Look[] }
  | { type: "ribbon"; cloth: Cloth; color: string; text?: string }
  | { type: "scratch"; under: NonNullable<Scratch["under"]> | null; color: string };

type Colours = Pick<Resolved, "accent" | "wax" | "ink" | "envelope"> & Partial<Resolved>;
type Shut = { closure?: Closure; seal: string; sealShape: SealShape; kind?: Kind; scratch?: Scratch };
export const GOLD = "#c9a13b", SILVER = "#b9bcc4";

/** The first of these that stands out on `on`, or the one that does most. */
const clear = (on: string, enough: number, ...from: string[]) => from.find((c) => contrast(c, on) >= enough) ?? from.reduce((a, b) => (contrast(b, on) > contrast(a, on) ? b : a));

/** The charms a zip hangs: two letters hang one each, anything else hangs alone. */
function charmsOf(c: Extract<Closure, { type: "zip" }>, art: string, tint: string): Look[] {
  const a = c.charm;
  if (a?.type === "text" && [...a.text.replace(/\s/g, "")].length === 2) return [...a.text.replace(/\s/g, "")].map((t) => ({ art: { type: "text", text: t }, finish: "metal", tint }));
  if (a?.type === "text") return [{ art: a, finish: "metal", tint }];
  if (a) return [{ art: a.type === "emoji" ? { type: "emoji", emoji: EMOJI[a.emoji] } : a, finish: "vinyl", tint: "#ffffff" }];
  return [{ art: { type: "emoji", emoji: art as (typeof EMOJI)[Emoji] }, finish: "vinyl", tint: "#ffffff" }];
}

export function closing(card: Shut, s: Colours): Closing {
  const c = card.closure;
  const dress = () => dressOf({ kind: card.kind ?? "letter", closure: c }, { id: "parchment", paper: "#fbf8f1", ...s } as Resolved);
  if (card.scratch) return { type: "scratch", under: card.scratch.under ?? null, color: card.scratch.color ?? dress().foil };
  if (c?.type === "zip") { const d = dress(), metal = c.metal ?? d.zip.metal; return { type: "zip", tape: c.color ?? d.zip.tape, metal, charms: charmsOf(c, d.art, metal === "black" ? METAL_TINT.silver : METAL_TINT[metal]) }; }
  if (c?.type === "ribbon") { const d = dress(); return { type: "ribbon", cloth: c.cloth ?? d.ribbon.cloth, color: c.color ?? d.ribbon.color, ...(c.text !== undefined ? { text: c.text } : {}) }; }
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
