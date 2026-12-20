/**
 * A letter's resolved look and its envelope, shared by the app (client) and the server (link
 * previews), so a WhatsApp preview shows exactly the envelope the guest will open.
 */
import type { EnvModel, SlotView } from "@/components/craft";
import type { Face, Postal } from "@/components/extras/stamp";
import type { ClosureModel, Under } from "@/components/closure/still";
import type { Bits } from "@/components/extras/confetti";
import type { LiningLook } from "@/components/extras/lining";
import { closing, type Closing } from "./closure/look";
import { dressOf, facts, ribbonText, type Dress } from "./extras/dress";
import { ticketText } from "./closure/ticket";
import { luminance, shade } from "./color";
import { STYLE_MAIL, envelopeBlocks, slotText } from "./mail";
import { isEmpty } from "./blocks";
import type { Block, Card, EnvSlot, StampBlock } from "./model";
import { FONTS, resolveStyle } from "./styles";

export const cardStyle = (card: Card) => resolveStyle(card.style, card.custom);

/**
 * Everything an envelope needs for a letter, in one place: colors from its style, what closes it,
 * and what's written on it for a given guest. Every envelope in the app renders from this.
 */
/** What a foil hides, resolved: the day if the letter has one, else the occasion's drawing. */
function under(card: Card, d: Dress, u: Extract<Closing, { type: "scratch" }>["under"]): Under {
  const f = facts(card);
  if (u && typeof u === "object") return { kind: "image", src: u.image };
  if ((u ?? "date") === "date" && f.dated) return { kind: "date", day: f.day, month: f.month, year: f.year };
  return { kind: "art", file: d.art };
}

/** What closes it, ready to draw (components/closure/still.tsx). */
function closureModel(card: Card, shut: Closing, d: Dress, guestName?: string): ClosureModel {
  switch (shut.type) {
    case "ticket": return { ...shut, text: ticketText(card, guestName) };
    case "ribbon": return { type: "ribbon", cloth: shut.cloth, color: shut.color, text: shut.text ?? ribbonText(card) };
    case "scratch": return { type: "scratch", color: shut.color, under: under(card, d, shut.under) };
    default: return shut;
  }
}

/** The envelope's lining and confetti, resolved: absent on letters that never had them. */
export function extrasOf(card: Card, d = dressOf(card, cardStyle(card))): { lining?: LiningLook; confetti?: Bits } {
  const l = card.lining;
  return {
    ...(l ? { lining: "image" in l ? { image: l.image } : { pattern: l.pattern, colors: l.pattern === d.lining.pattern ? d.lining.colors : dressOf(card, { ...cardStyle(card), id: PATTERN_STYLE[l.pattern] }).lining.colors, art: [d.art, d.art2] } } : {}),
    ...(card.confetti ? { confetti: { bits: card.confetti === "art" ? ["art", "art2"] : d.confetti.bits, tints: d.confetti.tints, art: [d.art, d.art2] } } : {}),
  };
}
/** A style whose own lining is each pattern, for its colours when a letter picks another style's pattern. */
const PATTERN_STYLE = { marble: "romance", comb: "parchment", waves: "groovy", deco: "deco", aurora: "aurora", dots: "notebook", art: "minimal" } as const;

/**
 * A stamp, ready to draw. A stamp from before `postmark` and `keep` looks as it did: drawn or photo, postmarked with
 * the day and town and kept on the open letter; classic, with the plain postmark.
 */
function stampView(b: StampBlock, d: Dress, f: ReturnType<typeof facts>): Extract<SlotView, { kind: "stamp" }> {
  const own = b.image || b.drawing || b.art;
  const pm = b.postmark === undefined ? (own ? {} : undefined) : b.postmark || undefined;
  const postal: Postal | undefined = pm && { town: pm.text ?? (f.city || f.sign), ...(pm.date === false ? {} : { day: f.day, month: f.month, year: f.year }) };
  if (!own) return { kind: "stamp", id: b.stamp || "love", ...(b.postmark === undefined ? { mark: "plain" as const } : postal ? { postal } : {}) };
  const face: Face = { ...d.stamp, ...(b.image ? { image: b.image } : b.drawing ? { drawing: b.drawing } : { art: d.art }) };
  return { kind: "stamp", id: b.stamp || "love", face, ...(postal ? { postal } : {}), ...((b.keep ?? true) ? { keep: true } : {}) };
}

export function envelopeOf(card: Card, guestName?: string): EnvModel {
  const s = cardStyle(card);
  const shut = closing(card, s), d = dressOf(card, s), f = facts(card);
  const slots: EnvModel["slots"] = {};
  for (const [slot, b] of Object.entries(envelopeBlocks(card)) as [EnvSlot, Block][]) {
    const text = slotText(card, slot, guestName); // blank slots draw nothing for guests, same rule as the letter
    if (b.type === "heading" && text) slots[slot] = { kind: "heading", text, size: b.size };
    else if (b.type === "text" && text) slots[slot] = { kind: "text", text, align: b.align };
    else if (b.type === "stamp" && !isEmpty(b, card)) slots[slot] = stampView(b, d, f);
  }
  return {
    paper: s.envelope, letter: s.paper, wax: s.wax,
    ink: luminance(s.envelope) < 0.3 ? "#f4f1ea" : shade(s.envelope, -0.72), // legible on its own stock
    closure: closureModel(card, shut, d, guestName),
    ...extrasOf(card, d),
    trim: STYLE_MAIL[card.style].trim,
    hand: FONTS[s.sign].css,
    slots,
  };
}

