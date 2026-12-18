import "server-only";
import { Output, generateText } from "ai";
import { nanoid } from "nanoid";
import { z } from "zod";
import { newBlock } from "./blocks";
import { Card, KINDS, LANGS, type Block, type Lang } from "./model";
import { OCCASION, gathers } from "./occasions";
import { fromPreset } from "./presets";
import { STYLE_IDS, type StyleId } from "./styles";
import { UI_TEXT } from "./ui";
import { parseWhen } from "./when";

/**
 * The assistant: a few sentences about an occasion become a letter ready to edit — the right
 * occasion, style, language, texts, date, place, links/QR, RSVP and guests — plus a short note on
 * anything the person still has to fill in. The model fills a small plan; the letter itself is
 * built and validated here with the editor's own schemas, so it can't produce something the app
 * couldn't.
 */

const MODEL = process.env.ASSISTANT_MODEL ?? "google/gemini-3.5-flash-lite";

/** What each style feels like, for choosing one that fits the description. */
const STYLE_MOOD: Record<StyleId, string> = {
  parchment: "old parchment, medieval, storybook, rustic",
  midnight: "dark navy and gold, night, elegant evening",
  romance: "soft pink serif, romantic, weddings",
  botanical: "sage green, nature, garden, countryside, forest",
  notebook: "handwritten notebook, casual, friendly",
  minimal: "clean white, modern, simple",
  launch: "dark tech, product launch, meetups, talks",
  groovy: "70s/80s retro, colourful, disco",
  deco: "black and gold art deco, Gatsby, glamour",
  ivory: "ivory, refined, understated elegance",
  brutal: "bold brutalist, loud, design-y",
  bubblegum: "pink playful, kids, baby showers",
  confetti: "colourful confetti, birthdays, parties",
  typewriter: "typewriter, personal letter, nostalgic",
  pocket: "8-bit pixel game, gamers, geeky",
  terminal: "code terminal, hackathons, developer meetups",
  blueprint: "technical drawing, architecture, engineering, maker workshops",
  aurora: "northern lights, dark teal, tech launches, demo days",
  badge: "conference badge, talks, company events, networking",
  ticket: "admission ticket, concerts, shows, raffles",
  swiss: "red Swiss poster, design talks, exhibitions",
  bauhaus: "Bauhaus shapes, design, art openings",
  orbit: "space, planets, sci-fi, launches",
  airmail: "airmail letter, travel, long distance, love letters",
  legalpad: "yellow legal pad, quick note, casual letters",
  calligraphy: "white card, fine script, formal, weddings",
  kraft: "kraft paper, handmade, craft, workshops",
  watercolor: "watercolour, soft, spring, baptisms, weddings",
  gothic: "blackletter print, medieval, dramatic, metal",
  chrome: "silver Y2K, clubs, release parties",
  tropical: "palm leaves, sunset, pool and beach parties",
  western: "wanted poster, saloon, country",
  cinema: "red curtain and marquee lights, film nights, premieres",
  spooky: "Halloween, orange moon, horror",
  festive: "Christmas green, fairy lights, snow",
  gingham: "picnic cloth, barbecues, trattoria",
  comic: "comic book, superheroes, kids, game nights",
  sunburst: "70s sun rays, warm, summer, brunch",
  editorial: "pink fashion magazine, bachelorette, brand events",
  emerald: "emerald and gold, gala, anniversaries",
  azulejo: "blue glazed tiles, Mediterranean, lunches, housewarmings",
  clouds: "blue sky and clouds, babies, children",
};

const nullable = <T extends z.ZodType>(t: T) => t.nullable();

/** The editor's own words for its parts (in the language the person sees the app in), so the note points at what they see. */
const sections = (l: Lang) => {
  const u = UI_TEXT[l];
  return `the page for guests and sending "${u.editor.invite}", add a part "${u.add}", style "${u.theme}", image block "${u.blocks.image}" and its button "${u.imagine}", link button "${u.blocks.link}", QR block "${u.blocks.qr}", signature "${u.blocks.signature}", RSVP "${u.blocks.rsvp}"`;
};

const Plan = z.object({
  lang: z.enum(LANGS).describe("Language of the person's message: the letter is written in it"),
  kind: z.enum(KINDS).describe("The closest occasion. Use event, launch, letter or party when nothing more specific fits"),
  style: z.enum(STYLE_IDS as [StyleId, ...StyleId[]]),
  title: z.string().describe("Letter title. Use {name} where each guest's name should go when there are or will be several guests, e.g. \"{name}, ¡cumplo años!\""),
  message: z.string().describe("One to three warm sentences in the person's voice, using the details they gave (setting, mood). No date, address or links here: those get their own blocks."),
  date: nullable(z.object({
    start: z.string().describe('Local date "YYYY-MM-DD", or "YYYY-MM-DDTHH:mm" only if a time was given. Resolve weekdays like "el sábado 17 de octubre" using today\'s date.'),
    end: nullable(z.string()),
  })),
  place: nullable(z.object({ name: z.string().describe("Short name of the place"), address: z.string().describe("What a map can find: town, address or landmark. Empty if unknown.") })),
  link: nullable(z.object({ label: z.string(), href: z.string().describe("Exact URL given by the person, or empty if they only described it") })).describe("A link the guests should open (e.g. a WhatsApp group, a playlist, a gift list)"),
  qr: nullable(z.object({ data: z.string().describe("Exact URL to encode, or empty if not given yet"), caption: z.string() })).describe("A QR code, when the person asks for one or the letter is likely printed"),
  rsvp: nullable(z.object({ channel: z.enum(["whatsapp", "sms", "email"]), contact: z.string().describe("Phone or email given, or empty") })).describe("Only when they gave a contact for replies. Guests can always reply on the invitation itself."),
  schedule: nullable(z.array(z.object({ time: z.string().describe("HH:mm"), what: z.string() }))),
  dressCode: nullable(z.string()),
  gifts: nullable(z.string()),
  signature: nullable(z.string().describe("The host's name, if known")),
  initials: nullable(z.string().describe("1-3 letters for the envelope's closure, from the host's name")),
  illustration: nullable(z.string()).describe("If the person describes a setting, theme or mood worth picturing, a short English prompt for an illustration of it (scene only, no text or lettering). Otherwise null."),
  guests: z.array(z.string()).describe("Guest names mentioned (empty if none were given)"),
  notes: z.string().describe("One or two short sentences to the person, in their language: what you prepared, and the answer to anything they asked. Don't list what is missing: the app shows that itself. Empty if there is nothing useful to add."),
});
type Plan = z.infer<typeof Plan>;

const instructions = (today: string, uiLang: Lang) => `You set up invitations and letters in Magic Envelope, a free app where a letter arrives in a sealed envelope and each guest gets their own link with their name.
Today is ${today}.

What the app can do (so you can answer "can it…?" questions and use it):
- Blocks: title, text, date (with add-to-calendar), place (map + directions), countdown, link button, QR code, RSVP (guests reply on the invitation with one tap and the host sees who is coming; no phone or email needed), schedule, dress code, gifts, music, signature, reply letter (whoever reads it answers with a letter of their own; it comes by itself in letters with no RSVP).
- Guests: one personal link per guest; {name} in the title/text becomes each guest's name. Letters can also be exported as images (one per guest, or a ZIP) to send or print.
- Styles (choose the one that best fits the occasion and the setting described):
${Object.entries(STYLE_MOOD).map(([id, mood]) => `  - ${id}: ${mood}`).join("\n")}

Rules:
- Only use facts the person gave. Never invent phone numbers, emails, links, times or addresses: leave them empty.
- Text in [square brackets] is a blank the person didn't fill in: treat it as unknown and never copy it.
- Only add a link, QR, schedule, dress code or gifts when the person mentions or asks for them (null otherwise). Date, place and a warm message are always welcome.
- Write in the person's language, warmly and briefly, like the host would.
- If they'll invite several people or ask for a template with different names, put {name} in the title.
- In notes, never write {name}: say that each guest's name appears on their own letter once they add guests.
- In notes, call the app's parts exactly by these names: ${sections(uiLang)}. Don't name styles or any internal ids.
- If you suggested an illustration, it is not made yet: say its description is ready and they get it by tapping the image block and its button.
- A link the person hasn't given yet (e.g. their WhatsApp group) goes in the link button for them to paste; tell them that once pasted they can also add a QR block with it for printed copies.`;

/** Plan → a validated letter (not published: it opens in the editor as a draft). */
export function letterFrom(p: Plan): { card: Card; guests: { id: string; name: string }[]; notes: string; imagePrompts: Record<string, string> } {
  const lang: Lang = p.lang;
  const base = fromPreset(p.kind, p.style, lang); // the occasion's seal and envelope; blocks are replaced below
  const block = <T extends Block["type"]>(type: T, fields: object) => ({ ...newBlock(type), ...fields, id: nanoid(8) }) as Block;
  const blocks: Block[] = [block("heading", { text: p.title.slice(0, 200) })];
  // an illustration is one tap away, not generated unasked: the image block waits with its description ready
  const imagePrompts: Record<string, string> = {};
  if (p.illustration?.trim()) {
    const img = block("image", { src: "" });
    imagePrompts[img.id] = p.illustration.trim().slice(0, 500);
    blocks.push(img);
  }
  if (p.message) blocks.push(block("text", { text: p.message.slice(0, 2000) }));
  // Something people come to always has its date, its place and who's coming: what isn't known yet stays
  // blank, which guests never see and the editor points at.
  const gathering = gathers(p.kind);
  const start = p.date && parseWhen(p.date.start) ? p.date.start : "";
  if (start || gathering) blocks.push(block("date", { start, ...(start && p.date?.end && parseWhen(p.date.end) ? { end: p.date.end } : {}) }));
  if (p.date && parseWhen(p.date.start) && (p.kind === "party" || p.kind === "wedding" || OCCASION[p.kind].blocks.includes("countdown"))) blocks.push(block("countdown", { to: "" }));
  if (p.place || gathering) blocks.push(block("place", { name: (p.place?.name ?? "").slice(0, 200), address: (p.place?.address ?? "").slice(0, 200) }));
  if (p.schedule?.length) blocks.push(block("agenda", { items: p.schedule.slice(0, 20).map((s) => ({ time: s.time.slice(0, 10), what: s.what.slice(0, 200) })) }));
  if (p.dressCode) blocks.push(block("dress", { text: p.dressCode.slice(0, 200) }));
  // One place to paste a link. An empty QR would encode this letter's own link (the app's default),
  // so a QR is only added once its destination is known; until then the link button holds the spot.
  const qrUrl = p.qr?.data.trim() || p.link?.href.trim() || "";
  if (p.link || (p.qr && !qrUrl)) blocks.push(block("link", { label: (p.link?.label || p.qr?.caption || "").slice(0, 200), href: (p.link?.href || qrUrl).slice(0, 2048) }));
  if (p.qr && qrUrl) blocks.push(block("qr", { data: qrUrl.slice(0, 2048), caption: p.qr.caption.slice(0, 200) }));
  if (p.gifts) blocks.push(block("gift", { text: p.gifts.slice(0, 200) }));
  if (p.rsvp || gathering) blocks.push(block("rsvp", p.rsvp ? { channel: p.rsvp.channel, contacts: { whatsapp: "", sms: "", email: "", [p.rsvp.channel]: p.rsvp.contact.slice(0, 200) } } : {}));
  // always signed: an unknown host leaves an empty signature to fill (guests never see empty blocks)
  blocks.push(block("signature", { text: (p.signature ?? "").slice(0, 200) }));
  if (!blocks.some((b) => b.type === "rsvp")) blocks.push(block("reply", {}));
  // a couple's two initials go on the wax with a heart between them (E♥N); anyone else's are stamped in metal.
  // What people come to keeps its ticket.
  const ini = p.initials?.replace(/[^\p{L}]/gu, "").slice(0, 3).toUpperCase();
  const couple = ini?.length === 2 && /[&+]| y | and | et | e | und /i.test(p.signature ?? "");
  const closed: Partial<Card> = !ini || base.closure?.type === "ticket" ? {}
    : couple ? { seal: `duo:${ini[0]}|${ini[1]}`, closure: undefined } : { closure: { type: "sticker", art: { type: "text", text: ini }, finish: "metal" } };
  const card = Card.parse({ ...base, lang, kind: p.kind, style: p.style, blocks, ...closed });
  const guests = p.guests.map((n) => n.trim()).filter(Boolean).slice(0, 200).map((name) => ({ id: nanoid(6), name: name.slice(0, 80) }));
  return { card, guests, notes: p.notes.slice(0, 600), imagePrompts };
}

export async function planLetter(description: string, today: string, uiLang: Lang) {
  const { output } = await generateText({
    model: MODEL,
    instructions: instructions(today, uiLang),
    prompt: description,
    output: Output.object({ schema: Plan }),
    maxOutputTokens: 1500,
  });
  return letterFrom(output);
}
