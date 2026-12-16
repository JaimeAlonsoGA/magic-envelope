/**
 * What a letter still lacks, as things to tap. Only suggestions: nothing here stops anyone from inviting.
 * Each one names a block (and, where it matters, the field) so the editor can open right on it.
 */
import { countdownTarget, isEmpty, rsvpContact } from "./blocks";
import type { Block, BlockType, Card } from "./model";
import type { UIText } from "./ui";
import { parseWhen } from "./when";

export type Focus = "address" | "contact";
export type Suggestion = { blockId: string; type: BlockType; label: string; focus?: Focus };

/** What people miss most when it isn't there comes first. */
const ORDER: BlockType[] = ["date", "place", "heading", "text", "link", "rsvp", "agenda", "dress", "gift", "music", "countdown", "signature", "image"];

/** "[place]" left over from an idea on the home page. */
const gapIn = (b: Block) => (b.type === "heading" || b.type === "text" || b.type === "signature" ? b.text.match(/\[[^\][\n]{1,40}\]/)?.[0] : undefined);

function check(b: Block, card: Card, fix: UIText["fix"], ui: UIText): Omit<Suggestion, "blockId" | "type"> | null {
  const gap = gapIn(b);
  if (gap) return { label: fix.gap(gap) };
  switch (b.type) {
    case "date": {
      const w = parseWhen(b.end) ?? parseWhen(b.start);
      if (!w) return { label: fix.date };
      const over = w.allDay ? new Date(w.date.getFullYear(), w.date.getMonth(), w.date.getDate() + 1) : w.date;
      return over.getTime() < Date.now() ? { label: fix.datePast } : null;
    }
    case "place":
      if (b.address.trim()) return null;
      return { label: b.name.trim() ? fix.address : fix.place, focus: b.name.trim() ? "address" : undefined };
    case "rsvp":
      return b.contacts[b.channel].trim() && !rsvpContact(b) ? { label: fix.contact, focus: "contact" } : null;
    case "countdown":
      // it follows the date block: filling that one fills both
      return !countdownTarget(card, b.to) && !card.blocks.some((x) => x.type === "date") ? { label: fix.date } : null;
    default:
      if (!isEmpty(b, card)) return null;
      if (b.type === "heading") return { label: fix.title };
      if (b.type === "text") return { label: fix.text };
      if (b.type === "link") return { label: fix.link };
      if (b.type === "image") return { label: fix.image };
      if (b.type === "signature") return { label: fix.signature };
      return { label: fix.other(ui.blocks[b.type]) };
  }
}

export function suggestions(card: Card, ui: UIText): Suggestion[] {
  return card.blocks
    .flatMap((b) => { const s = check(b, card, ui.fix, ui); return s ? [{ blockId: b.id, type: b.type, ...s }] : []; })
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}
