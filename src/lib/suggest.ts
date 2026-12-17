/**
 * What a letter still lacks, as things to tap. Only suggestions: nothing here stops anyone from inviting.
 * Each one names a block (and, where it matters, the field) so the editor can open right on it.
 */
import { countdownTarget, isEmpty, rsvpContact } from "./blocks";
import type { Block, BlockType, Card } from "./model";
import type { UIText } from "./ui";
import { parseWhen } from "./when";

export type Focus = "address" | "contact";
/** `adds`: something to put in, as opposed to something to put right. */
export type Suggestion = { blockId: string; type: BlockType; label: string; focus?: Focus; adds?: boolean };

/** What people miss most when it isn't there comes first. */
const ORDER: BlockType[] = ["date", "place", "heading", "text", "link", "rsvp", "agenda", "dress", "gift", "music", "countdown", "signature"];

/** "[place]" left over from an idea on the home page. */
const gapIn = (b: Block) => (b.type === "heading" || b.type === "text" || b.type === "signature" ? b.text.match(/\[[^\][\n]{1,40}\]/)?.[0] : undefined);

function check(b: Block, card: Card, ui: UIText): Omit<Suggestion, "blockId" | "type"> | null {
  const gap = gapIn(b);
  if (gap) return { label: gap };
  switch (b.type) {
    case "date": {
      const w = parseWhen(b.end) ?? parseWhen(b.start);
      if (!w) return { label: ui.blocks.date, adds: true };
      const over = w.allDay ? new Date(w.date.getFullYear(), w.date.getMonth(), w.date.getDate() + 1) : w.date;
      return over.getTime() < Date.now() ? { label: ui.fix.datePast } : null;
    }
    case "place":
      if (b.address.trim()) return null;
      return b.name.trim() ? { label: ui.address, focus: "address", adds: true } : { label: ui.blocks.place, adds: true };
    case "rsvp":
      return b.contacts[b.channel].trim() && !rsvpContact(b) ? { label: ui.fix.contact, focus: "contact" } : null;
    case "countdown":
      // it follows the date block: filling that one fills both
      return !countdownTarget(card, b.to) && !card.blocks.some((x) => x.type === "date") ? { label: ui.blocks.date, adds: true } : null;
    case "image": // optional: an empty one simply isn't shown
      return null;
    default:
      return isEmpty(b, card) ? { label: ui.blocks[b.type], adds: true } : null;
  }
}

export function suggestions(card: Card, ui: UIText): Suggestion[] {
  return card.blocks
    .flatMap((b) => { const s = check(b, card, ui); return s ? [{ blockId: b.id, type: b.type, ...s }] : []; })
    .sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}
