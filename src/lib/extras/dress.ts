/**
 * How the new things on an envelope look for one letter, worked out from its occasion and its style, so nobody has
 * to choose: the drawing on the stamp, the lining's pattern and colours, the ribbon, the zip, the foil and the
 * confetti. And what a new letter of each occasion starts with. Shared by the browser and the server.
 */
import { countdownTarget } from "../blocks";
import { DEFAULT } from "../closure/defaults";
import { EMOJI, type Cloth, type Closure, type Emoji, type ZipMetal } from "../closure/model";
import { luminance, mixHex, shade } from "../color";
import type { Card, Kind } from "../model";
import { OCCASION } from "../occasions";
import type { Resolved } from "../styles";
import { whenTime } from "../when";
import type { Confetti, Lining, Pattern, Scratch } from "./model";

/** Shapes of confetti. `art` and `art2`: the occasion's own drawings. */
export const BITS = ["round", "strip", "zig", "star", "heart", "petal", "art", "art2"] as const;
export type Bit = (typeof BITS)[number];

export type Dress = {
  /** The occasion's drawings (files in public/closure), the first one leading. */
  art: string; art2: string;
  stamp: { sky: string; glow: string; ink: string };
  lining: { pattern: Pattern; colors: string[] };
  foil: string;
  confetti: { bits: Bit[]; tints: string[] };
  zip: { metal: ZipMetal; tape: string };
  ribbon: { cloth: Cloth; color: string };
};

const LOVE: Kind[] = ["wedding", "savethedate", "anniversary", "loveletter", "ask"];
const SOFT: Kind[] = ["baptism", "communion", "baby", "thanks", "apology"];
const PARTY: Kind[] = ["party", "bachelor", "halloween", "quinceanera", "genderreveal", "opening"];
const BRIGHT: Kind[] = ["birthday", "petbirthday", "gamenight", "barbecue", "reunion", "graduation", "christmas", "housewarming"];

/** The lining that suits each style. */
const PATTERN_OF: Partial<Record<string, Pattern>> = {
  deco: "deco", cinema: "deco", emerald: "deco", gothic: "deco", festive: "deco",
  aurora: "aurora", orbit: "aurora", launch: "aurora", midnight: "aurora", chrome: "aurora", terminal: "aurora", spooky: "aurora",
  groovy: "waves", sunburst: "waves", tropical: "waves", bubblegum: "waves",
  notebook: "dots", confetti: "dots", comic: "dots", gingham: "dots", clouds: "dots", pocket: "dots",
  parchment: "comb", typewriter: "comb", airmail: "comb", legalpad: "comb", kraft: "comb", western: "comb",
  romance: "marble", watercolor: "marble", calligraphy: "marble", ivory: "marble", editorial: "marble", botanical: "marble",
};

const file = (e: Emoji) => EMOJI[e];
/** The emoji a letter's closure shows, if it shows one. */
const emojiOf = (c?: Closure) => (c?.type === "sticker" && c.art.type === "emoji" ? c.art.emoji : c?.type === "zip" && c.charm?.type === "emoji" ? c.charm.emoji : undefined);

/** Colours that stand out on `on`: the first of them that does, or the one that does most. */
const apart = (on: string, ...from: string[]) => from.find((c) => Math.abs(luminance(c) - luminance(on)) > 0.12) ?? from[0];

export function dressOf(card: Pick<Card, "kind" | "closure">, s: Resolved): Dress {
  const own = DEFAULT[card.kind], first = emojiOf(card.closure) ?? emojiOf(own.closure) ?? own.pick[0];
  const second = own.pick.find((e) => e !== first) ?? own.pick[0];
  const k = card.kind, love = LOVE.includes(k), dark = luminance(s.envelope) < 0.08;
  const sky = mixHex(s.accent, "#ffffff", 0.35), pattern = PATTERN_OF[s.id] ?? "art";
  const gold = "#d9b36a";
  const colors: Record<Pattern, string[]> = {
    marble: [mixHex(s.paper, "#ffffff", 0.5), mixHex(s.accent, "#ffffff", 0.45), s.accent, gold, shade(s.accent, -0.45)],
    comb: [mixHex(s.paper, "#ffffff", 0.3), s.wax, mixHex(s.paper, "#ffffff", 0.3), shade(s.accent, -0.25)],
    waves: [mixHex(s.accent, "#ffe45e", 0.7), s.accent, s.wax, mixHex(s.accent, "#ff9a3c", 0.5), shade(s.wax, -0.55)],
    deco: [shade(s.envelope, -0.55), "#ffd26b", shade(s.accent, -0.2)],
    aurora: ["#120b2e", s.accent, "#38d6e8", "#f2a6ff", "#0d0d14"],
    dots: [mixHex(s.paper, "#ffffff", 0.6), "#ff5a6a", "#2f6fde", "#ffc22e", "#2fb98a"],
    art: [mixHex(s.accent, "#ffffff", 0.85), s.accent, shade(s.accent, -0.4)],
  };
  const tints = love ? [mixHex(s.accent, "#ffffff", 0.35), "#f6c9c2", s.accent, gold, "#fbe6df"]
    : k === "letter" || OCCASION[k].group === "letters" ? [s.wax, shade(s.wax, -0.25), mixHex(s.wax, "#ffffff", 0.25)]
    : PARTY.includes(k) ? ["#ffe45e", s.accent, s.wax, "#ff9a3c", "#35d6c3"]
    : BRIGHT.includes(k) || OCCASION[k].group === "family" ? ["#ff5a6a", "#2f6fde", "#ffc22e", "#2fb98a", "#ffffff"]
    : [s.accent, mixHex(s.accent, "#ffffff", 0.5), "#ffd26b", "#ffffff"];
  const bits: Bit[] = love ? ["petal", "heart"] : OCCASION[k].group === "letters" || SOFT.includes(k) ? ["petal"] : PARTY.includes(k) ? ["round", "strip", "zig"]
    : BRIGHT.includes(k) || OCCASION[k].group === "family" ? ["round", "strip", "star"] : ["star", "strip"];
  const cloth: Cloth = love || SOFT.includes(k) ? "satin" : OCCASION[k].group === "letters" || k === "christmas" || k === "dinner" ? "velvet"
    : PARTY.includes(k) || k === "launch" ? "holo" : BRIGHT.includes(k) || OCCASION[k].group === "family" ? "twine" : "ribbed";
  return {
    art: file(first), art2: file(second),
    stamp: { sky, glow: mixHex(s.accent, "#fffbe8", 0.85), ink: shade(s.accent, -0.45) },
    lining: { pattern, colors: colors[pattern] },
    foil: love ? "#d9a68f" : PARTY.includes(k) ? apart("#ffffff", s.accent, "#e94f9b") : dark ? "#b9bcc4" : "#d8a23a",
    confetti: { bits, tints },
    zip: { metal: dark ? "silver" : OCCASION[k].group === "letters" ? "brass" : "gold", tape: apart(s.envelope, s.accent, s.wax, s.ink) },
    ribbon: { cloth, color: cloth === "velvet" ? apart(s.envelope, s.wax, s.accent) : cloth === "twine" ? apart(s.envelope, "#e0433f", s.accent) : apart(s.envelope, s.accent, s.wax, s.ink) },
  };
}

/** The colours a zip's tape or a ribbon can be, after its own. */
export const CLOTH_COLORS = ["#b4536b", "#8c1527", "#e0433f", "#e0b04c", "#2f7d5b", "#2560c9", "#6a1fb0", "#f1e6d4", "#1d1d22"];
export const FOIL_COLORS = ["#d8a23a", "#d9a68f", "#b9bcc4", "#e94f9b", "#3f7fd8", "#3aa37a", "#6f5bd0"];
export const METAL_TINT: Record<ZipMetal, string> = { gold: "#d7ab4a", silver: "#c3c7cf", brass: "#b98a42", black: "#55535f" };

/* ───────────── What a new letter starts with ───────────── */

/** Closures that are not stickers or tickets, by occasion. The rest keep lib/closure/defaults.ts. */
const TIED: Partial<Record<Kind, Closure>> = {
  wedding: { type: "ribbon", cloth: "satin" },
  anniversary: { type: "ribbon", cloth: "satin" },
  christmas: { type: "ribbon", cloth: "velvet" },
  savethedate: { type: "zip" },
  bachelor: { type: "zip" },
};
const CONFETTI: Kind[] = ["party", "birthday", "bachelor", "genderreveal", "quinceanera", "graduation", "launch", "petbirthday", "baby", "opening"];
/** Occasions whose envelopes are lined: what is kept, given or celebrated at home. */
const LINED = (k: Kind) => !["work", "culture"].includes(OCCASION[k].group) && k !== "event";

export type Extras = { closure: Closure; lining?: Lining; confetti?: Confetti; scratch?: Scratch };
/** What a new letter of this occasion and style starts with. Letters made before these existed have none of it. */
export function startsWith(kind: Kind, style: Resolved): Extras {
  const closure = structuredClone(TIED[kind] ?? DEFAULT[kind].closure);
  return {
    closure,
    ...(LINED(kind) ? { lining: { pattern: dressOf({ kind, closure }, style).lining.pattern } } : {}),
    ...(CONFETTI.includes(kind) ? { confetti: true } : {}),
    ...(kind === "genderreveal" ? { scratch: {} } : {}),
  };
}

/* ───────────── What the letter says about itself ───────────── */

/** Its day and town, in the few words that fit on a postmark, a ribbon or under a foil. `sent`: for a letter without a date. */
export function facts(card: Card, sent = Date.now()) {
  const of = <T extends string>(type: T) => card.blocks.find((b): b is Extract<Card["blocks"][number], { type: T }> => b.type === type);
  const when = of("date")?.start || countdownTarget(card, of("countdown")?.to ?? ""), t = whenTime(when), dated = !Number.isNaN(t);
  const at = new Date(dated ? t : sent), place = of("place"), heading = card.blocks.find((b) => b.type === "heading" && b.text.trim());
  const month = at.toLocaleDateString(card.lang, { month: "short" }).replace(/\.$/, "").slice(0, 4).toLocaleUpperCase(card.lang);
  const title = heading?.type === "heading" ? heading.text.replace(/\{name\}/g, "").replace(/[:¡!¿?]/g, "").replace(/\s+/g, " ").trim() : "";
  const sign = of("signature")?.text.split("\n").pop()?.trim() ?? "";
  // the town is what an address ends with, without its postcode
  const city = (place?.address.split(",").map((p) => p.replace(/\b\d{4,6}\b/g, "").trim()).filter(Boolean).pop() ?? place?.name ?? "").trim();
  const short = `${at.getDate()}·${at.getMonth() + 1}·${String(at.getFullYear()).slice(2)}`;
  return { title, sign, city, dated, day: at.getDate(), month, year: at.getFullYear(), short };
}

/** What a ribbon prints when it isn't told: the title and the day, or who signs. */
export const ribbonText = (card: Card) => { const f = facts(card); return (f.dated ? `${f.title}  ${f.short}` : `${f.title} ${f.sign}`).trim().slice(0, 60); };
