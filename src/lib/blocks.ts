import { nanoid } from "nanoid";
import {
  AlignCenter, CalendarDays, Clock3, Clapperboard, Gift, Heading1, PartyPopper, Hourglass, Image as ImageIcon, Link2,
  MapPin, Mail, MailOpen, Music, PenLine, QrCode, SeparatorHorizontal, Shirt, Stamp as StampIcon, type LucideIcon,
} from "lucide-react";
import { musicEmbed } from "./actions";
import { val } from "./fields";
import { t } from "./i18n";
import { OCCASION, isLetterKind } from "./occasions";
import { NAME_TOKEN, fillName } from "./personalize";
import type { Block, BlockOf, BlockType, Card, Lang } from "./model";
import { STYLE_MAIL } from "./mail";
import type { StyleId } from "./styles";
import { videoSource } from "./video";
import { parseWhen } from "./when";

export const BLOCK_ICON: Record<BlockType, LucideIcon> = {
  heading: Heading1, text: AlignCenter, image: ImageIcon, date: CalendarDays, place: MapPin,
  countdown: Hourglass, link: Link2, qr: QrCode, rsvp: Mail, reply: MailOpen, agenda: Clock3,
  dress: Shirt, gift: Gift, signature: PenLine, divider: SeparatorHorizontal, music: Music, stamp: StampIcon,
  video: Clapperboard, surprise: PartyPopper,
};

/**
 * The Add panel: every block by what someone wants to do with it, four to a row and always in this order.
 */
export const ADD_GROUPS = [
  ["say", ["heading", "text", "signature", "divider"]],
  ["when", ["date", "place", "countdown", "agenda"]],
  ["guests", ["rsvp", "reply", "dress", "gift"]],
  ["more", ["image", "video", "music", "surprise"]],
  ["links", ["link", "qr"]],
] as const satisfies [string, BlockType[]][];

/** After an occasion's own blocks, what else is of use there, best first. */
const ALSO: Record<"letters" | "public" | "private", BlockType[]> = {
  letters: ["reply", "signature", "image", "music", "link", "date", "video", "surprise"],
  public: ["rsvp", "date", "image", "link", "countdown", "qr", "signature", "music", "video"],
  private: ["image", "music", "gift", "dress", "countdown", "signature", "agenda", "link", "surprise", "video"],
};

/** The four blocks that suit this occasion best and aren't on the invitation yet, in the panel's own order. */
export function suggestedBlocks(card: Card): BlockType[] {
  const { blocks, group } = OCCASION[card.kind];
  const also = ALSO[isLetterKind(card.kind) ? "letters" : group === "home" || group === "family" || card.kind === "party" ? "private" : "public"];
  const best = [...new Set([...blocks, ...also])]
    .filter((t) => t !== "divider" && !card.blocks.some((b) => b.type === t)).slice(0, 4);
  return ADD_GROUPS.flatMap(([, types]): BlockType[] => [...types]).filter((t) => best.includes(t));
}

const uid = () => nanoid(8);

/** A date ~3 weeks from now at 19:00 local, as "YYYY-MM-DDTHH:mm". */
export function soon(days = 21, hour = 19) {
  const d = new Date(Date.now() + days * 864e5);
  d.setHours(hour, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`;
}

/** A fresh, empty block. Empty blocks show a labelled placeholder in the editor and nothing to guests. */
export function newBlock(type: BlockType): Block {
  const id = uid();
  switch (type) {
    case "heading": return { id, type, text: "", size: "xl", italic: false };
    case "text": return { id, type, text: "", align: "center", italic: false };
    case "image": return { id, type, src: "", shape: "wide" };
    case "date": return { id, type, start: soon(), interactive: true };
    case "place": return { id, type, name: "", address: "", interactive: true };
    case "countdown": return { id, type, to: "" };
    case "link": return { id, type, label: "", href: "", icon: "link", interactive: true };
    case "qr": return { id, type, data: "" };
    case "rsvp": return { id, type, collect: true, channel: "whatsapp", contacts: { whatsapp: "", sms: "", email: "" }, interactive: true };
    case "reply": return { id, type };
    case "agenda": return { id, type, items: [{ time: "", what: "" }] };
    case "dress": return { id, type, text: "", board: [] };
    case "gift": return { id, type, text: "", interactive: true };
    case "signature": return { id, type, text: "", hand: true };
    case "divider": return { id, type, style: "flourish" };
    case "music": return { id, type, href: "" };
    case "stamp": return { id, type, stamp: "", postmark: false, keep: false };
    case "video": return { id, type, src: "", autoplay: false };
    case "surprise": return { id, type, content: "code", code: "", href: "", src: "", text: "" };
  }
}

/* ───────────── Starting points ─────────────
 * Each occasion's own start is in lib/presets.ts.
 */

/** Default start: a blank letter (title + text placeholders). */
export function blankCard(style: StyleId, lang: Lang): Card {
  return { v: 1, lang, kind: "letter", style, seal: "icon:sparkle", sealShape: "scallop", closure: { type: "sticker", art: { type: "emoji", emoji: "✨" }, finish: "wax" }, envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: STYLE_MAIL[style].stamp, postmark: false, keep: false } } }, blocks: [newBlock("heading"), newBlock("text"), newBlock("reply")] };
}

/**
 * A preset as someone starts editing it. The sample date only makes previews look real: in a letter
 * that will be sent it would be a made-up date nobody chose, so it starts blank, to be filled in.
 */
export const toFill = (card: Card): Card => ({ ...card, blocks: card.blocks.map(blankDate) });
const blankDate = (b: Block): Block => (b.type === "date" ? { ...b, start: "", end: undefined } : b);
/** A new block from the "Add" palette (same rule: no made-up date). */
export const addBlock = (type: BlockType) => blankDate(newBlock(type));

export function cardTitle(card: Card, guestName?: string) {
  const h = card.blocks.find((b) => b.type === "heading" && b.text.trim());
  return (h?.type === "heading" && fillName(h.text.trim(), card, guestName)) || t(card.lang).kinds[card.kind];
}

/**
 * The letter's title for lists, without the per-guest name: "{name}, ¡ven a mi cumple!" reads
 * "¡Ven a mi cumple!" rather than "Querido Invitado, ¡ven…".
 */
/** A filename from a title: ASCII, lowercase, no guest-name fallback. */
export const fileSlug = (s: string) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "letter";

export function listTitle(card: Card) {
  const h = card.blocks.find((b) => b.type === "heading" && b.text.trim());
  const bare = h?.type === "heading" ? h.text.replaceAll(NAME_TOKEN, "").replace(/^[\s,;:.·—–-]+|[\s,;:—–-]+$/g, "").replace(/\s{2,}/g, " ") : "";
  // capitalise the first letter, past any opening "¡", "¿" or quote
  const i = bare.search(/\p{L}/u);
  return bare ? (i < 0 ? bare : bare.slice(0, i) + bare[i].toLocaleUpperCase(card.lang) + bare.slice(i + 1)) : t(card.lang).kinds[card.kind];
}

const fold = (s: string, lang: Lang) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLocaleLowerCase(lang);

const signatureOf = (card: Card) => {
  const b = card.blocks.find((x) => x.type === "signature" && x.text.trim());
  return b?.type === "signature" ? b.text.trim() : "";
};

/**
 * A heading that is only someone's name is not an email subject ("Jaime").
 * A one-word occasion ("Fiesta", "Boda") still is, and so is a real title.
 */
function personalTitle(occasion: string, card: Card, guest: string) {
  const bare = fold(occasion, card.lang);
  if (!bare) return true;
  const sign = fold(signatureOf(card), card.lang);
  if (sign && bare === sign) return true;
  if (guest && bare === fold(guest, card.lang)) return true;
  const raw = occasion.trim();
  if (/[!?¡¿.…]/.test(raw) || raw.split(/\s+/).length !== 1) return false;
  if (!/^[\p{L}][\p{L}'’-]*$/u.test(raw)) return false;
  return !Object.values(t(card.lang).kinds).some((k) => fold(k, card.lang) === bare);
}

/** listTitle with a name pulled out can leave "¡Nos casamos, !". Close that up for the email only. */
function mailOccasion(card: Card) {
  return listTitle(card).replace(/\s*[,;:·—–-]+\s*(?=[!?…]|$)/g, "").replace(/\s{2,}/g, " ").trim();
}

/** Subject for the email that carries this letter. Never just the host's or guest's name. */
export function letterSubject(card: Card, guestName?: string) {
  const dict = t(card.lang);
  const occasion = mailOccasion(card);
  const guest = guestName?.trim() ?? "";
  const kindName = dict.kinds[card.kind];
  if (!personalTitle(occasion, card, guest) && fold(occasion, card.lang) !== fold(kindName, card.lang)) return occasion;
  return isLetterKind(card.kind) ? dict.guest.mail.forYou : kindName;
}

/** The note a host sends with a letter: a short email, and an even shorter chat line. */
export function letterNote(card: Card, guestName: string | undefined, link: string) {
  const g = t(card.lang).guest;
  const guest = guestName?.trim() || undefined;
  const subject = letterSubject(card, guestName);
  const occasion = mailOccasion(card);
  const sign = signatureOf(card);
  const home = (() => { try { return new URL(link).origin; } catch { return "https://magic-envelope.com"; } })();
  const parts = [g.mail.hello(guest), ""];
  if (subject === occasion) parts.push(occasion, "");
  parts.push(g.mail.lead, link, "");
  if (sign) parts.push(sign, "");
  parts.push(g.mail.brand, home);
  return { subject, email: parts.join("\n"), chat: `${g.mail.chat(guest)}\n${link}` };
}

/** The letter's event date (its first date block), if it has one. */
export const eventDate = (card: Card) => {
  const d = card.blocks.find((b) => b.type === "date");
  return d?.type === "date" ? parseWhen(d.start)?.date ?? null : null;
};

/** Effective countdown target: its own date, or the card's first event date. */
export function countdownTarget(card: Card, to: string) {
  if (to) return to;
  const date = card.blocks.find((b) => b.type === "date");
  return date?.type === "date" ? date.start : "";
}

/* ───────────── Emptiness: the single rule for "has nothing a guest can use" ───────────── */

export const rsvpContact = (b: BlockOf<"rsvp">) => val(b.channel === "email" ? "email" : "phone", b.contacts[b.channel]);

/** Digital-only blocks have nothing to show in an image. */
export const DIGITAL_ONLY = new Set<Block["type"]>(["countdown", "music", "reply"]);

/** What a surprise holds, if it holds anything: the one field its content uses. */
export function surpriseInside(b: BlockOf<"surprise">) {
  if (b.content === "code") return b.code.trim() || null;
  if (b.content === "link") return val("url", b.href);
  if (b.content === "image") return val("url", b.src);
  return videoSource(b.src) ? b.src.trim() : null;
}

export function isEmpty(b: Block, card: Card, flat = false) {
  if (flat && DIGITAL_ONLY.has(b.type)) return true;
  switch (b.type) {
    case "heading": case "text": case "signature": return !b.text.trim();
    case "image": return !val("url", b.src);
    case "place": return !b.name.trim() && !b.address.trim();
    case "link": return !val("url", b.href);
    // answering needs the letter itself; on paper only a contact is of any use
    case "rsvp": return !rsvpContact(b) && (flat || !b.collect || !b.interactive);
    case "agenda": return !b.items.some((i) => i.what.trim());
    case "dress": return !b.text.trim() && b.board.length === 0;
    case "gift": return !b.text.trim() && !b.iban?.trim() && !val("url", b.href);
    case "music": return !musicEmbed(b.href);
    case "date": return !val("datetime", b.start);
    case "countdown": return !val("datetime", countdownTarget(card, b.to));
    case "stamp": return !b.stamp && !b.art && !b.image && !b.drawing;
    // a video file has nothing to show in an image without its still
    case "video": { const v = videoSource(b.src); return !v || (flat && v.kind === "file" && !val("url", b.poster)); }
    case "surprise": return !surpriseInside(b);
    default: return false;
  }
}

/** Can guests answer on this letter? The server takes no answers for one that doesn't ask. */
export const asksRsvp = (card: Card) => card.blocks.some((b) => b.type === "rsvp" && b.interactive && !isEmpty(b, card));

/** Can it be answered with another letter? The same: without the block, none is taken. */
export const asksReply = (card: Card) => card.blocks.some((b) => b.type === "reply");

/** Does anything show for a guest? A letter with nothing on it can't be sent. */
export const hasContent = (card: Card) => card.blocks.some((b) => b.type !== "divider" && b.type !== "reply" && !isEmpty(b, card));

/** A QR with no content of its own encodes the letter's link, so even its image needs that link to exist. */
export const needsLink = (card: Card) => card.blocks.some((b) => b.type === "qr" && !b.data.trim());

/** The host's WhatsApp, when their letter answers there: where a guest who wrote back can tell them. */
export const hostWhatsApp = (card: Card) => {
  const b = card.blocks.find((x) => x.type === "rsvp");
  return b?.type === "rsvp" && b.channel === "whatsapp" ? rsvpContact(b) || null : null;
};
