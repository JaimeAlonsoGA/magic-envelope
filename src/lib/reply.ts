/** A reply is a letter like any other: what somebody wrote, on paper that goes with the one they received. */
import type { Closure } from "./closure/model";
import { Card, type Card as Letter } from "./model";
import { NAME_TOKEN } from "./personalize";
import type { StyleId } from "./styles";

/**
 * The envelope a reply goes in, picked with one tap once it's closed. Without one it's the received letter's own, so
 * doing nothing looks right. Each is a colour with what closes it; the paper inside stays the letter's.
 */
export const COVERS = {
  kraft: { envelope: "#c9a77c", closure: { type: "sticker", art: { type: "emoji", emoji: "❤️" }, finish: "wax", color: "#9b1c22" } },
  blush: { envelope: "#f2cfd0", closure: { type: "sticker", art: { type: "emoji", emoji: "🌸" }, finish: "vinyl" } },
  sage: { envelope: "#bccbb0", closure: { type: "sticker", art: { type: "emoji", emoji: "🌿" }, finish: "vinyl" } },
  night: { envelope: "#26324a", closure: { type: "sticker", art: { type: "emoji", emoji: "⭐" }, finish: "metal", color: "#c9a13b" } },
} as const satisfies Record<string, { envelope: string; closure: Closure }>;
export type CoverId = keyof typeof COVERS;
export const COVER_IDS = Object.keys(COVERS) as CoverId[];

/** How it looks: the received letter's own look, or another style (replies from before), and the envelope picked. */
export type Paper = Pick<Letter, "style" | "custom" | "seal" | "sealShape" | "lang" | "closure">;
export function paperOf({ style, custom, seal, sealShape, lang }: Letter, other?: StyleId, cover?: CoverId): Paper {
  const base: Paper = other && other !== style ? { style: other, seal, sealShape, lang } : { style, custom, seal, sealShape, lang };
  const c = cover && COVERS[cover];
  return c ? { ...base, custom: { ...base.custom, envelope: c.envelope }, closure: c.closure as Closure } : base;
}

/** "{name}" is ours to fill only in the host's own letter. In somebody's reply it's just what they typed. */
const asTyped = (s: string) => s.replaceAll(NAME_TOKEN, "{⁠name}");
const none = (slot: string) => ({ id: slot, type: "text" as const, text: "", align: "left" as const, italic: false });

/**
 * Signed, in a closed envelope with the sender's name on the back, like real mail: it's what shows first, so the
 * front stays blank. No pictures, links or anything else that does something: text and a signature.
 */
export function replyCard(paper: Paper, { text, name }: { text: string; name: string }): Letter {
  const sign = asTyped(name);
  return Card.parse({
    v: 1, kind: "letter", ...paper, recipient: "",
    envelope: { blocks: {
      "front-tl": none("front-tl"), "front-bl": none("front-bl"), "front-tr": { id: "front-tr", type: "stamp", stamp: "" },
      "back-center": { ...none("back-center"), text: sign, align: "center" },
    } },
    blocks: [{ id: "text", type: "text", text: asTyped(text), align: "left" }, { id: "sign", type: "signature", text: sign }],
  });
}

/** The name a letter is signed with, for "To …". Empty when it's only closing words ("With love"). */
export const signedBy = (card: Letter) => {
  const b = card.blocks.find((x) => x.type === "signature" && x.text.trim());
  const text = b?.type === "signature" ? b.text.trim() : "";
  return text.length <= 40 && !text.includes(NAME_TOKEN) ? text : "";
};

/** For "Only Ana can read it": one person's name, or nothing, where a sentence with it wouldn't read well. */
export const onePerson = (name: string) => (/[&+,/]|\s(?:y|e|i|and|et|und|ed)\s/i.test(name) ? "" : name);
