/**
 * What holds an envelope shut, as it is stored with the letter: a ticket with the event's own facts, or a sticker
 * (a picture in a material). A letter without one keeps the wax seal it was sent with (`seal`, `sealShape`).
 * On its own because the model checks it before anything else is loaded.
 */
import { z } from "zod";

export const FINISHES = ["vinyl", "holo", "metal", "wax"] as const;
export type Finish = (typeof FINISHES)[number];

/** Every emoji with artwork, and its files in public/closure (Fluent Emoji by Microsoft, MIT: LICENSE.txt there). */
export const EMOJI = {
  "❤️": "heart", "💞": "hearts", "💌": "loveletter", "🌹": "rose", "🫶": "hands", "💍": "ring", "🥂": "cheers", "🎂": "cake",
  "🎉": "party", "🪩": "disco", "🎈": "balloon", "🎁": "gift", "🚀": "rocket", "⭐": "star", "✨": "sparkle", "🔥": "fire",
  "🏆": "trophy", "👑": "crown", "🎓": "cap", "🎟️": "ticket", "🎸": "guitar", "🎤": "mic", "🎵": "note", "🎨": "palette",
  "📚": "books", "🍿": "popcorn", "🎲": "die", "🍷": "wine", "🍹": "cocktail", "🍖": "meat", "🍕": "pizza", "🍓": "strawberry",
  "🏡": "house", "🏕️": "camping", "✈️": "airplane", "🎣": "fishing", "👋": "wave", "⏳": "hourglass", "🕊️": "dove", "🍼": "bottle",
  "🌸": "blossom", "🌻": "sunflower", "🌿": "herb", "🍀": "clover", "🌳": "oak", "🎄": "tree", "🎅": "santa", "⛄": "snowman",
  "❄️": "snowflake", "☀️": "sun", "🌙": "moon", "🎃": "pumpkin", "👻": "ghost", "🐾": "paw", "🐶": "dog", "🐱": "cat",
  "🦄": "unicorn", "🦋": "butterfly", "🐙": "octopus", "🐲": "dragon",
} as const;
export type Emoji = keyof typeof EMOJI;
export const EMOJIS = Object.keys(EMOJI) as Emoji[];
/** The same emoji with or without its "draw me in colour" mark. */
const bare = (s: string) => s.replace(/️/g, "");
const known = new Map(EMOJIS.map((e) => [bare(e), e]));

/** How many letters fit and still read, and how much can be drawn. */
export const TEXT_MAX = 5, STROKES_MAX = 40, POINTS_MAX = 800;

const Point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
export type Stroke = z.infer<typeof Point>[];
/** Lines drawn with a finger: points from 0 to 1, across and down. A sticker and a stamp take the same. */
export const Strokes = z.array(z.array(Point).min(1)).min(1).max(STROKES_MAX).refine((s) => s.reduce((n, k) => n + k.length, 0) <= POINTS_MAX, { message: `${POINTS_MAX} points at most` });

export const Art = z.discriminatedUnion("type", [
  z.object({ type: z.literal("emoji"), emoji: z.preprocess((v) => (typeof v === "string" ? known.get(bare(v.trim())) ?? v : v), z.enum(EMOJIS, { error: `One of ${EMOJIS.join(" ")}` })) }),
  z.object({
    type: z.literal("text"),
    text: z.string().max(60).transform((s) => s.normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim())
      .refine((s) => s && [...s].length <= TEXT_MAX, { message: `1 to ${TEXT_MAX} characters` }),
  }),
  /** Lines drawn with a finger: points from 0 to 1, across and down. */
  z.object({
    type: z.literal("drawing"),
    strokes: Strokes,
  }),
  /** Named like a picture block, so whatever looks after a letter's pictures looks after this one too. */
  z.object({ type: z.literal("image"), src: z.string().trim().min(1).max(2000) }),
]);
export type Art = z.infer<typeof Art>;

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/).optional();
/** What a ribbon is made of, and what a zip's teeth are cast in. */
export const CLOTHS = ["satin", "velvet", "ribbed", "holo", "twine"] as const;
export type Cloth = (typeof CLOTHS)[number];
export const ZIP_METALS = ["gold", "silver", "brass", "black"] as const;
export type ZipMetal = (typeof ZIP_METALS)[number];
/** What a ribbon can print: the letter's own title and date when it says nothing. */
export const RIBBON_TEXT_MAX = 40;

export const Closure = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ticket"), color }),
  z.object({ type: z.literal("sticker"), art: Art, finish: z.enum(FINISHES).default("vinyl"), color }),
  /** Pulled by its charm, two sliders part along the flap's edges. `color`: its tape. Two letters hang two charms. */
  z.object({ type: z.literal("zip"), charm: Art.optional(), metal: z.enum(ZIP_METALS).optional(), color }),
  /** Pulled by an end, the bow unties and slips off. Ribbons print the letter's title and date (`text`, "" for none). */
  z.object({ type: z.literal("ribbon"), cloth: z.enum(CLOTHS).optional(), color, text: z.string().max(RIBBON_TEXT_MAX).transform((s) => s.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim()).optional() }),
  z.object({ type: z.literal("none") }),
]);
export type Closure = z.infer<typeof Closure>;
