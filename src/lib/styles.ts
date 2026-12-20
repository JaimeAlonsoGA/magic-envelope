/**
 * Letter styles = small design systems. A style is a set of tokens (type, color, background, frame,
 * control shape, envelope). Every letter primitive reads these tokens through CSS variables, so adding
 * a style is data only. A letter can override some tokens (`card.custom`) on top of its style.
 */
import type { CSSProperties } from "react";
import { luminance } from "./color";
import type { Lang } from "./model";

/* ───────────── Fonts ───────────── */

export const FONTS = {
  medieval: { label: "Medieval", css: "var(--font-medieval)", head: 1, body: 1 },
  fell: { label: "Old Style", css: "var(--font-fell)", head: 1, body: 1 },
  playfair: { label: "Elegant", css: "var(--font-playfair)", head: 1, body: 1 },
  kalam: { label: "Handwritten", css: "var(--font-kalam)", head: 1, body: 1 },
  inter: { label: "Clean", css: "var(--font-inter)", head: 0.92, body: 0.95 },
  grotesk: { label: "Grotesk", css: "var(--font-grotesk)", head: 0.95, body: 0.95 },
  monoton: { label: "Neon", css: "var(--font-monoton)", head: 0.85, body: 1, display: true },
  righteous: { label: "Groovy", css: "var(--font-righteous)", head: 1, body: 1 },
  pixel: { label: "Pixel", css: "var(--font-pixel)", head: 0.5, body: 0.62 },
  vt323: { label: "Terminal", css: "var(--font-vt323)", head: 1.2, body: 1.3 },
  cinzel: { label: "Roman", css: "var(--font-cinzel)", head: 0.9, body: 0.9 },
  fredoka: { label: "Rounded", css: "var(--font-fredoka)", head: 1, body: 1 },
  courier: { label: "Typewriter", css: "var(--font-courier)", head: 0.9, body: 0.95 },
  bebas: { label: "Poster", css: "var(--font-bebas)", head: 1.3, body: 1.2 },
  mono: { label: "Code", css: "var(--font-mono)", head: 0.82, body: 0.88 },
  unbounded: { label: "Wide", css: "var(--font-unbounded)", head: 0.76, body: 0.82 },
  syne: { label: "Expressive", css: "var(--font-syne)", head: 1, body: 1 },
  orbitron: { label: "Space", css: "var(--font-orbitron)", head: 0.85, body: 0.88 },
  bungee: { label: "Signage", css: "var(--font-bungee)", head: 0.82, body: 0.85, display: true },
  jost: { label: "Geometric", css: "var(--font-jost)", head: 1, body: 1.02 },
  caveat: { label: "Marker", css: "var(--font-caveat)", head: 1.25, body: 1.3 },
  aurore: { label: "Pen", css: "var(--font-aurore)", head: 1.15, body: 1.25 },
  patrick: { label: "School", css: "var(--font-patrick)", head: 1.12, body: 1.22 },
  pinyon: { label: "Calligraphy", css: "var(--font-pinyon)", head: 1.35, body: 1.4, display: true },
  cormorant: { label: "Literary", css: "var(--font-cormorant)", head: 1.12, body: 1.28 },
  fraktur: { label: "Blackletter", css: "var(--font-fraktur)", head: 1.05, body: 1.1, display: true },
  pacifico: { label: "Beach", css: "var(--font-pacifico)", head: 0.9, body: 0.95, display: true },
  lobster: { label: "Diner", css: "var(--font-lobster)", head: 1.05, body: 1.05, display: true },
  rye: { label: "Western", css: "var(--font-rye)", head: 0.88, body: 0.9, display: true },
  limelight: { label: "Theatre", css: "var(--font-limelight)", head: 0.95, body: 0.95, display: true },
  creepster: { label: "Horror", css: "var(--font-creepster)", head: 1.2, body: 1.1, display: true },
  xmas: { label: "Festive", css: "var(--font-xmas)", head: 1.15, body: 1.15, display: true },
  bangers: { label: "Comic", css: "var(--font-bangers)", head: 1.2, body: 1.15, display: true },
  shrikhand: { label: "Seventies", css: "var(--font-shrikhand)", head: 0.92, body: 0.95, display: true },
  bodoni: { label: "Fashion", css: "var(--font-bodoni)", head: 1.05, body: 1 },
  dmserif: { label: "Headline", css: "var(--font-dmserif)", head: 1, body: 1, display: true },
  // signature hands (lib/styles HAND): for a name at the foot of a letter
  delafield: { label: "Signature", css: "var(--font-delafield)", head: 1.5, body: 1.6, display: true },
  dafoe: { label: "Brush pen", css: "var(--font-dafoe)", head: 1.2, body: 1.25, display: true },
  homemade: { label: "Pen", css: "var(--font-homemade)", head: 0.85, body: 0.9, display: true },
} as const;
export type FontId = keyof typeof FONTS;
/** Display-only faces are for titles; secondary headings (dates, names, digits) fall back to the body face. */
const isDisplay = (f: FontId) => "display" in FONTS[f];
export const FONT_IDS = Object.keys(FONTS) as FontId[];
/** Faces only for signatures: not offered for titles or text. */
export const HAND_FONTS: FontId[] = ["delafield", "dafoe", "homemade"];

/* ───────────── Tokens ───────────── */

export const STYLE_GROUPS = ["Classic", "Elegant", "Modern", "Playful", "Retro"] as const;

/** The line around the letter (components/card/frame.tsx draws them). */
export type Frame = "ornate" | "rule" | "none" | "glow" | "pixel" | "groovy" | "soft"
  | "window" | "draft" | "badge" | "ticket" | "airmail" | "stitch" | "label" | "double" | "heavy" | "comic" | "bulbs" | "lights" | "tile" | "fan" | "band";
export type Shape = "pill" | "glass" | "solid" | "pixel" | "square";
export type Texture = "parchment" | "dots" | "grain" | "scanlines" | "none";

export type Style = {
  name: string;
  group: (typeof STYLE_GROUPS)[number];
  head: FontId; body: FontId; sign: FontId;
  paper: string; // solid paper color (envelope letter, fallbacks, custom override)
  bg?: string; // richer CSS background for the letter (gradients); dropped when paper is customized
  ink: string; accent: string; onAccent: string;
  wax: string; envelope: string;
  texture: Texture; frame: Frame; shape: Shape;
  headCase?: "upper" | "normal"; headWeight?: number; headTracking?: string;
  page?: string; // backdrop behind the letter on the guest page
};

/** Background layers, first on top. A pattern stays in the margins or close to the paper's own tone, so text always reads. */
const layers = (...l: string[]) => l.join(", ");
/** A disc at a point: "at 100% 0", radius in px. */
const disc = (color: string, r: number, at: string) => `radial-gradient(circle at ${at}, ${color} 0 ${r}px, transparent ${r + 0.7}px)`;
/** A striped leaf in a corner. */
const leaf = (at: string) => `radial-gradient(circle at ${at}, #0f6b4f 0 12px, #2c9a6b 12px 18px, #0f6b4f 18px 30px, #2c9a6b 30px 36px, #0f6b4f 36px 48px, transparent 48.7px)`;

export const STYLES = {
  parchment: {
    name: "Parchment", group: "Classic", head: "medieval", body: "fell", sign: "kalam",
    paper: "#f6ecd3", ink: "#3b2a1a", accent: "#7a3b16", onAccent: "#f6ecd3", wax: "#a3172b", envelope: "#e7d3a7",
    texture: "parchment", frame: "ornate", shape: "pill",
  },
  midnight: {
    name: "Midnight", group: "Classic", head: "medieval", body: "fell", sign: "kalam",
    paper: "#151a2e", ink: "#ece6d6", accent: "#e3b55b", onAccent: "#151a2e", wax: "#b8862b", envelope: "#262d4b",
    texture: "dots", frame: "ornate", shape: "pill", page: "#0d1020",
  },
  romance: {
    name: "Romance", group: "Classic", head: "playfair", body: "fell", sign: "kalam",
    paper: "#fff4f2", ink: "#4a2230", accent: "#b03a5f", onAccent: "#fff4f2", wax: "#c2456b", envelope: "#f3d3d6",
    texture: "none", frame: "rule", shape: "pill",
  },
  botanical: {
    name: "Botanical", group: "Classic", head: "playfair", body: "fell", sign: "kalam",
    paper: "#eef3e6", ink: "#1f3324", accent: "#356b3c", onAccent: "#eef3e6", wax: "#5b3a1e", envelope: "#cfdcbf",
    texture: "parchment", frame: "rule", shape: "pill",
  },
  notebook: {
    name: "Notebook", group: "Modern", head: "kalam", body: "kalam", sign: "kalam",
    paper: "#fdfcf7", ink: "#1d2b45", accent: "#2560c9", onAccent: "#fdfcf7", wax: "#2f6fde", envelope: "#cfe0f7",
    texture: "dots", frame: "none", shape: "pill",
  },
  minimal: {
    name: "Minimal", group: "Modern", head: "grotesk", body: "inter", sign: "kalam",
    paper: "#ffffff", ink: "#141414", accent: "#141414", onAccent: "#ffffff", wax: "#141414", envelope: "#ecebe6",
    texture: "none", frame: "none", shape: "solid", headWeight: 600, headTracking: "-0.02em",
  },
  launch: {
    name: "Neon", group: "Modern", head: "inter", body: "inter", sign: "inter",
    paper: "#0d0d14",
    bg: "radial-gradient(90% 55% at 0% 0%, #3a1f7a 0%, transparent 60%), radial-gradient(80% 50% at 100% 100%, #0b4a6e 0%, transparent 60%), #0d0d14",
    ink: "#ececf3", accent: "#c4b5fd", onAccent: "#0d0d14", wax: "#7c3aed", envelope: "#1d1d29",
    texture: "grain", frame: "glow", shape: "glass", headWeight: 650, headTracking: "-0.03em",
    page: "radial-gradient(70% 45% at 50% 0%, #1d1240 0%, #07070b 70%)",
  },
  groovy: {
    name: "Groovy 80s", group: "Retro", head: "monoton", body: "righteous", sign: "righteous",
    paper: "#3b0a52",
    bg: "radial-gradient(120% 70% at 50% 110%, #ffb347 0%, #ff3d7f 30%, transparent 60%), linear-gradient(180deg, #1f0533 0%, #4a0e6b 45%, #8e1f8c 100%)",
    ink: "#fff3e0", accent: "#ffe45e", onAccent: "#2b0a3d", wax: "#ff3d7f", envelope: "#ff9a5a",
    texture: "grain", frame: "groovy", shape: "solid", headCase: "upper", page: "#16041f",
  },
  deco: {
    name: "Gatsby", group: "Elegant", head: "cinzel", body: "playfair", sign: "playfair",
    paper: "#111012", bg: "radial-gradient(80% 50% at 50% 0%, #2a2318 0%, transparent 70%), #111012",
    ink: "#efe6d2", accent: "#d4b26a", onAccent: "#111012", wax: "#b8963f", envelope: "#1f1d1a",
    texture: "grain", frame: "ornate", shape: "pill", headCase: "upper", headTracking: "0.08em", page: "#0a0a0a",
  },
  ivory: {
    name: "Ivory", group: "Elegant", head: "cinzel", body: "playfair", sign: "playfair",
    paper: "#fbf9f4", ink: "#2b2724", accent: "#8c6d46", onAccent: "#fbf9f4", wax: "#6b4f2f", envelope: "#ece5d8",
    texture: "grain", frame: "rule", shape: "pill", headTracking: "0.06em",
  },
  brutal: {
    name: "Brutal", group: "Modern", head: "bebas", body: "grotesk", sign: "grotesk",
    paper: "#f1f1ec", ink: "#0a0a0a", accent: "#ff3b00", onAccent: "#0a0a0a", wax: "#ff3b00", envelope: "#e1e1da",
    texture: "none", frame: "none", shape: "pixel", headCase: "upper", headTracking: "0.01em",
  },
  bubblegum: {
    name: "Bubblegum", group: "Playful", head: "fredoka", body: "fredoka", sign: "fredoka",
    paper: "#ffe3ef", bg: "linear-gradient(160deg, #ffd6e8 0%, #e2dcff 55%, #d9f7ec 100%)",
    ink: "#3b2a5a", accent: "#ff4f9a", onAccent: "#1f1033", wax: "#ff4f9a", envelope: "#ffc2dc",
    texture: "none", frame: "soft", shape: "solid", headWeight: 600,
  },
  confetti: {
    name: "Confetti", group: "Playful", head: "fredoka", body: "fredoka", sign: "fredoka",
    paper: "#fffdf7",
    bg: [
      ["#ff5a36", "12% 18%"], ["#2b59ff", "78% 10%"], ["#ffc21a", "40% 70%"], ["#17b890", "88% 62%"], ["#b04dff", "22% 90%"],
    ].map(([c, at]) => `radial-gradient(circle at ${at}, ${c} 0 3px, transparent 3.5px) 0 0 / 150px 150px`).join(", ") + ", #fffdf7",
    ink: "#1f2340", accent: "#2b59ff", onAccent: "#ffffff", wax: "#ff5a36", envelope: "#ffe08a",
    texture: "none", frame: "soft", shape: "solid", headWeight: 600,
  },
  typewriter: {
    name: "Typewriter", group: "Retro", head: "courier", body: "courier", sign: "courier",
    paper: "#f3eee3", ink: "#1f1f1f", accent: "#a3261f", onAccent: "#f3eee3", wax: "#a3261f", envelope: "#e3d9c4",
    texture: "parchment", frame: "rule", shape: "pill", headWeight: 700,
  },
  pocket: {
    name: "Pocket 8-bit", group: "Retro", head: "pixel", body: "vt323", sign: "vt323",
    paper: "#9bbc0f", ink: "#0f380f", accent: "#234a23", onAccent: "#9bbc0f", wax: "#306230", envelope: "#8bac0f",
    texture: "scanlines", frame: "pixel", shape: "pixel", headCase: "upper", page: "#c9c9c3",
  },
  /* ── events and launches ── */
  terminal: {
    name: "Terminal", group: "Modern", head: "mono", body: "mono", sign: "caveat",
    paper: "#0b120d", ink: "#cdeed5", accent: "#4ade80", onAccent: "#07130b", wax: "#16a34a", envelope: "#1b2a20",
    texture: "none", frame: "window", shape: "square", headWeight: 700, headTracking: "-0.02em", page: "#050806",
  },
  blueprint: {
    name: "Blueprint", group: "Modern", head: "jost", body: "mono", sign: "patrick",
    paper: "#113a7c",
    bg: layers(
      "linear-gradient(rgb(255 255 255 / .11) 1px, transparent 1px) 0 0 / 100px 100px", "linear-gradient(90deg, rgb(255 255 255 / .11) 1px, transparent 1px) 0 0 / 100px 100px",
      "linear-gradient(rgb(255 255 255 / .06) 1px, transparent 1px) 0 0 / 20px 20px", "linear-gradient(90deg, rgb(255 255 255 / .06) 1px, transparent 1px) 0 0 / 20px 20px", "#113a7c"),
    ink: "#eaf2ff", accent: "#ffffff", onAccent: "#113a7c", wax: "#e4572e", envelope: "#0f3570",
    texture: "none", frame: "draft", shape: "square", headCase: "upper", headWeight: 500, headTracking: "0.08em", page: "#0c2c60",
  },
  aurora: {
    name: "Aurora", group: "Modern", head: "syne", body: "inter", sign: "inter",
    paper: "#04161c",
    bg: layers(
      "linear-gradient(rgb(4 22 28 / 0), #04161c) 0 0 / 100% 191px no-repeat",
      "linear-gradient(105deg, transparent 8%, rgb(45 212 160 / .42) 22%, transparent 38%, rgb(56 189 248 / .30) 52%, transparent 68%, rgb(167 139 250 / .34) 82%, transparent 96%) 0 0 / 100% 190px no-repeat",
      "radial-gradient(90% 260px at 50% 100%, rgb(16 120 110 / .55), transparent)", "#04161c"),
    ink: "#e6fbf5", accent: "#7df9c6", onAccent: "#04161c", wax: "#14b88a", envelope: "#0b2f38",
    texture: "none", frame: "glow", shape: "glass", headWeight: 800, headTracking: "-0.02em", page: "#020b0e",
  },
  badge: {
    name: "Badge", group: "Modern", head: "grotesk", body: "grotesk", sign: "grotesk",
    paper: "#ffffff", ink: "#10162b", accent: "#1746ff", onAccent: "#ffffff", wax: "#ff6b2c", envelope: "#dfe6ff",
    texture: "none", frame: "badge", shape: "solid", headWeight: 700, headTracking: "-0.03em",
  },
  ticket: {
    name: "Ticket", group: "Playful", head: "bungee", body: "jost", sign: "jost",
    paper: "#ffc233", ink: "#201400", accent: "#8c1d04", onAccent: "#fff4da", wax: "#c2340f", envelope: "#f3a712",
    texture: "none", frame: "ticket", shape: "square",
  },
  swiss: {
    name: "Swiss", group: "Modern", head: "inter", body: "inter", sign: "inter",
    paper: "#a50c17", bg: layers("linear-gradient(#fff, #fff) 2rem 1.75rem / 4.5rem 8px no-repeat", "linear-gradient(#fff, #fff) calc(100% - 2rem) calc(100% - 1.75rem) / 1.25rem 1.25rem no-repeat", "#a50c17"),
    ink: "#ffffff", accent: "#ffffff", onAccent: "#8d0a13", wax: "#1a1a1a", envelope: "#f4f2ee",
    texture: "none", frame: "none", shape: "square", headWeight: 800, headTracking: "-0.05em",
  },
  bauhaus: {
    name: "Bauhaus", group: "Retro", head: "jost", body: "jost", sign: "jost",
    paper: "#f4ecd8",
    bg: layers(disc("#d6301f", 52, "100% 0"), disc("#f2b21b", 46, "0 100%"), "linear-gradient(#1c4b9c, #1c4b9c) 0 0 / 34px 34px no-repeat", "linear-gradient(135deg, transparent 50%, #1a1a1a 50.5%) 100% 100% / 44px 44px no-repeat", "#f4ecd8"),
    ink: "#1a1a1a", accent: "#b8220f", onAccent: "#fff8ea", wax: "#1c4b9c", envelope: "#f2b21b",
    texture: "none", frame: "none", shape: "square", headWeight: 700, headTracking: "-0.01em",
  },
  orbit: {
    name: "Orbit", group: "Modern", head: "orbitron", body: "grotesk", sign: "grotesk",
    paper: "#0b0d2a",
    bg: layers(
      "radial-gradient(circle at 34px 30px, #ffd9a0 0, #f08a3c 14px, #8c3a14 25px, transparent 25.7px)",
      "radial-gradient(circle at 34px 30px, transparent 0 118px, rgb(255 255 255 / .22) 118.5px 119.5px, transparent 120px)", "radial-gradient(circle at 34px 30px, transparent 0 238px, rgb(255 255 255 / .14) 238.5px 239.5px, transparent 240px)",
      "radial-gradient(circle at 20% 30%, rgb(255 255 255 / .6) 0 1px, transparent 1.6px) 0 0 / 130px 130px", "radial-gradient(circle at 70% 80%, rgb(185 196 255 / .5) 0 1px, transparent 1.6px) 0 0 / 90px 110px", "linear-gradient(#0b0d2a, #1d1450)"),
    ink: "#e9ecff", accent: "#ffb870", onAccent: "#1a1030", wax: "#e0702a", envelope: "#1c1f4d",
    texture: "none", frame: "soft", shape: "pill", headWeight: 700, page: "#05061a",
  },
  /* ── letters ── */
  airmail: {
    name: "Airmail", group: "Classic", head: "aurore", body: "cormorant", sign: "aurore",
    paper: "#fffdf6", ink: "#1d2a4a", accent: "#24478f", onAccent: "#fffdf6", wax: "#c1272d", envelope: "#eef2f7",
    texture: "none", frame: "airmail", shape: "pill",
  },
  legalpad: {
    name: "Legal pad", group: "Classic", head: "caveat", body: "caveat", sign: "caveat",
    paper: "#fff3a3",
    bg: layers("linear-gradient(#8a2f2a, #8a2f2a) 0 0 / 100% 22px no-repeat", "linear-gradient(90deg, #e58a85 0 1px, transparent 1px 4px, #e58a85 4px 5px, transparent 5px) 20px 0 / 6px 100% no-repeat", "linear-gradient(transparent 31px, #c9dbd9 31px) 0 22px / 100% 32px", "#fff3a3"),
    ink: "#131e45", accent: "#1e3fa0", onAccent: "#fff9d6", wax: "#8a2f2a", envelope: "#f3e6a0",
    texture: "none", frame: "none", shape: "pill", headWeight: 700,
  },
  calligraphy: {
    name: "Calligraphy", group: "Elegant", head: "pinyon", body: "cormorant", sign: "pinyon",
    paper: "#fffefb", ink: "#22262e", accent: "#22262e", onAccent: "#fffefb", wax: "#7d8aa0", envelope: "#e6e9ee",
    texture: "none", frame: "none", shape: "pill",
  },
  kraft: {
    name: "Kraft", group: "Classic", head: "dmserif", body: "courier", sign: "caveat",
    paper: "#e2c193", bg: layers("repeating-linear-gradient(92deg, rgb(255 255 255 / .05) 0 2px, transparent 2px 7px)", "repeating-linear-gradient(3deg, rgb(80 45 10 / .05) 0 1px, transparent 1px 5px)", "#e2c193"),
    ink: "#27170a", accent: "#4f1d0b", onAccent: "#fdf1de", wax: "#8e2f1a", envelope: "#b98a55",
    texture: "grain", frame: "stitch", shape: "pill",
  },
  watercolor: {
    name: "Watercolour", group: "Elegant", head: "pinyon", body: "cormorant", sign: "pinyon",
    paper: "#fffdfb",
    bg: layers(
      "radial-gradient(circle at 0 0, rgb(244 151 142 / .75) 0, rgb(248 188 170 / .5) 90px, transparent 165px)", "radial-gradient(circle at 100% 0, rgb(250 208 137 / .7) 0, rgb(253 228 180 / .5) 70px, transparent 140px)",
      "radial-gradient(circle at 100% 100%, rgb(132 169 214 / .7) 0, rgb(178 205 236 / .5) 90px, transparent 170px)", "radial-gradient(circle at 0 100%, rgb(150 196 160 / .65) 0, rgb(195 223 198 / .45) 70px, transparent 140px)", "#fffdfb"),
    ink: "#3a2f3a", accent: "#8c2f4b", onAccent: "#fffdfb", wax: "#c8657a", envelope: "#fbe3dc",
    texture: "none", frame: "soft", shape: "pill",
  },
  gothic: {
    name: "Gothic", group: "Classic", head: "fraktur", body: "fell", sign: "fraktur",
    paper: "#f8f4ea", ink: "#15110d", accent: "#a50f1c", onAccent: "#f8f4ea", wax: "#15110d", envelope: "#d8d0bf",
    texture: "none", frame: "heavy", shape: "square", headWeight: 700,
  },
  /* ── parties ── */
  chrome: {
    name: "Chrome", group: "Retro", head: "unbounded", body: "grotesk", sign: "grotesk",
    paper: "#dfe5ef", bg: "linear-gradient(168deg, #f8fafd 0%, #c3cddd 18%, #f1f4f9 34%, #cfd8e6 52%, #fafbfd 70%, #bcc8da 88%, #e9eef5 100%)",
    ink: "#10131f", accent: "#3213c9", onAccent: "#ffffff", wax: "#6d7c98", envelope: "#b7c3d6",
    texture: "none", frame: "soft", shape: "solid", headWeight: 800, headTracking: "-0.04em",
  },
  tropical: {
    name: "Tropical", group: "Playful", head: "pacifico", body: "jost", sign: "pacifico",
    paper: "#ffc98a",
    bg: layers(
      leaf("0 0"), leaf("100% 0"), leaf("0 100%"), leaf("100% 100%"),
      "radial-gradient(circle at 50% 100%, #ffe9a8 0 84px, rgb(255 233 168 / .45) 85px 120px, transparent 121px)", "linear-gradient(#ffe0a3, #ffb486 70%, #ffa07e)"),
    ink: "#3b1233", accent: "#8a0f4e", onAccent: "#fff1dc", wax: "#0f6b4f", envelope: "#ff9d76",
    texture: "none", frame: "soft", shape: "solid",
  },
  western: {
    name: "Western", group: "Retro", head: "rye", body: "fell", sign: "fell",
    paper: "#e8c996", bg: layers("radial-gradient(75% 70% at 50% 50%, transparent 60%, rgb(110 60 15 / .38) 100%)", "#e8c996"),
    ink: "#2b1608", accent: "#6f2409", onAccent: "#fbe8c8", wax: "#6f2409", envelope: "#c99a5c",
    texture: "grain", frame: "double", shape: "square", headTracking: "0.02em",
  },
  cinema: {
    name: "Cinema", group: "Retro", head: "limelight", body: "jost", sign: "jost",
    paper: "#6a0d18", bg: layers("linear-gradient(90deg, rgb(0 0 0 / .35), transparent 16%, transparent 84%, rgb(0 0 0 / .35))", "repeating-linear-gradient(90deg, #5a0912 0, #7a121f 14px, #5a0912 28px)"),
    ink: "#fff1d6", accent: "#ffd26b", onAccent: "#3a060c", wax: "#d9a52e", envelope: "#8f1a28",
    texture: "none", frame: "bulbs", shape: "solid", page: "#2a0408",
  },
  spooky: {
    name: "Spooky", group: "Playful", head: "creepster", body: "grotesk", sign: "creepster",
    paper: "#1c1230",
    bg: layers(
      "radial-gradient(60px 46px at 12% 100%, #07040d 98%, transparent)", "radial-gradient(130px 34px at 48% 100%, #07040d 98%, transparent)", "radial-gradient(90px 50px at 88% 100%, #07040d 98%, transparent)",
      "radial-gradient(circle at calc(100% - 34px) 34px, #ffb347 0 24px, rgb(255 150 50 / .35) 25px, transparent 90px)", "linear-gradient(#140b26, #3a1a52)"),
    ink: "#f4e9ff", accent: "#ff9a3d", onAccent: "#1c1230", wax: "#e06a10", envelope: "#34204f",
    texture: "none", frame: "none", shape: "solid", headTracking: "0.04em", page: "#0c0716",
  },
  festive: {
    name: "Festive", group: "Playful", head: "xmas", body: "playfair", sign: "xmas",
    paper: "#0f4433", bg: layers("radial-gradient(circle at 25% 30%, rgb(255 255 255 / .5) 0 1.6px, transparent 2.2px) 0 0 / 74px 88px", "radial-gradient(circle at 75% 70%, rgb(255 255 255 / .35) 0 1.2px, transparent 1.8px) 0 0 / 52px 64px", "#0f4433"),
    ink: "#fff8e7", accent: "#ffd470", onAccent: "#0f3326", wax: "#b3202c", envelope: "#a91f2b",
    texture: "none", frame: "lights", shape: "pill", headWeight: 700, page: "#08281e",
  },
  gingham: {
    name: "Gingham", group: "Playful", head: "lobster", body: "patrick", sign: "lobster",
    paper: "#fffaf0", bg: layers("repeating-linear-gradient(90deg, rgb(200 25 35 / .55) 0 14px, transparent 14px 28px)", "repeating-linear-gradient(rgb(200 25 35 / .55) 0 14px, transparent 14px 28px)", "#fffaf0"),
    ink: "#33150f", accent: "#b5121f", onAccent: "#fffaf0", wax: "#b5121f", envelope: "#f3c9c4",
    texture: "none", frame: "label", shape: "pill",
  },
  comic: {
    name: "Comic", group: "Playful", head: "bangers", body: "patrick", sign: "bangers",
    paper: "#ffdf3f", bg: layers("radial-gradient(circle, rgb(255 150 20 / .42) 0 2.6px, transparent 3.2px) 0 0 / 13px 13px", "#ffdf3f"),
    ink: "#141414", accent: "#b3001f", onAccent: "#ffffff", wax: "#0067d6", envelope: "#39a7ff",
    texture: "none", frame: "comic", shape: "pixel", headTracking: "0.03em",
  },
  sunburst: {
    name: "Sunburst", group: "Retro", head: "shrikhand", body: "jost", sign: "jost",
    paper: "#fbd9a0", bg: "repeating-conic-gradient(from 0deg at 50% 100%, #fbe2b4 0 7.5deg, #f8c987 7.5deg 15deg)",
    ink: "#42180a", accent: "#8f2a06", onAccent: "#fff0d6", wax: "#1f6f6b", envelope: "#e2793a",
    texture: "none", frame: "soft", shape: "solid",
  },
  /* ── ceremonies and family ── */
  editorial: {
    name: "Editorial", group: "Elegant", head: "bodoni", body: "inter", sign: "bodoni",
    paper: "#f7bfcd", ink: "#170d10", accent: "#170d10", onAccent: "#f7bfcd", wax: "#170d10", envelope: "#f2e4e2",
    texture: "none", frame: "band", shape: "square", headWeight: 700, headTracking: "-0.03em",
  },
  emerald: {
    name: "Emerald", group: "Elegant", head: "cormorant", body: "cormorant", sign: "pinyon",
    paper: "#073b2d", bg: layers("radial-gradient(80% 60% at 50% 35%, #0f5743, transparent)", "#073b2d"),
    ink: "#f4efdf", accent: "#e9cb84", onAccent: "#073b2d", wax: "#b48c3a", envelope: "#0c4d3b",
    texture: "none", frame: "fan", shape: "pill", headCase: "upper", headWeight: 600, headTracking: "0.1em", page: "#04231b",
  },
  azulejo: {
    name: "Azulejo", group: "Elegant", head: "dmserif", body: "cormorant", sign: "dmserif",
    paper: "#fbfdff", ink: "#12315e", accent: "#1c4fa0", onAccent: "#ffffff", wax: "#d9a441", envelope: "#cfe0f5",
    texture: "none", frame: "tile", shape: "pill",
  },
  clouds: {
    name: "Clouds", group: "Playful", head: "patrick", body: "patrick", sign: "patrick",
    paper: "#cfeafc",
    bg: layers(
      ...[[4, 44], [17, 54], [31, 40], [45, 54], [58, 42], [72, 55], [86, 44], [98, 52]].map(([x, r]) => disc("#ffffff", r, `${x}% 100%`)),
      disc("#ffffff", 17, "26px 34px"), disc("#ffffff", 23, "50px 30px"), disc("#ffffff", 16, "74px 35px"), disc("#ffe38a", 26, "calc(100% - 40px) 38px"), "linear-gradient(#b5def8, #e3f4ff)"),
    ink: "#0c2a47", accent: "#0b4f80", onAccent: "#ffffff", wax: "#e2a21b", envelope: "#e9f6ff",
    texture: "none", frame: "soft", shape: "solid",
  },
} satisfies Record<string, Style>;

export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

/* ───────────── Customization ───────────── */

export type Custom = { accent?: string; paper?: string; ink?: string; envelope?: string; head?: FontId; body?: FontId; frame?: "none" | "rule" | "ornate" };

export type Resolved = Style & { id: StyleId; dark: boolean };

/**
 * The hand a signature is written in, for each style: a real signature on formal and quiet paper, a pen on paper
 * that is written on anyway, a brush pen where the style is loud. Only signatures with `hand` use it.
 */
const PEN: StyleId[] = ["notebook", "legalpad", "kraft", "typewriter", "blueprint", "terminal", "clouds", "gingham", "airmail"];
const BRUSH: StyleId[] = ["launch", "groovy", "brutal", "bubblegum", "confetti", "pocket", "aurora", "badge", "ticket", "bauhaus", "orbit", "chrome", "tropical", "western", "cinema", "spooky", "festive", "comic", "sunburst"];
export const handOf = (id: StyleId): FontId => (PEN.includes(id) ? "homemade" : BRUSH.includes(id) ? "dafoe" : "delafield");

/** Style tokens with the letter's overrides applied. The only way components read a style. */
export function resolveStyle(id: StyleId, custom?: Custom): Resolved {
  const base: Style = STYLES[id];
  const s: Style = {
    ...base,
    ...(custom?.accent ? { accent: custom.accent, wax: custom.accent } : {}),
    ...(custom?.ink ? { ink: custom.ink } : {}),
    ...(custom?.paper ? { paper: custom.paper, bg: undefined } : {}),
    ...(custom?.envelope ? { envelope: custom.envelope } : {}),
    ...(custom?.head ? { head: custom.head } : {}),
    ...(custom?.body ? { body: custom.body } : {}),
    ...(custom?.frame ? { frame: custom.frame } : {}),
  };
  if (custom?.accent) s.onAccent = luminance(custom.accent) > 0.18 ? "#141414" : "#ffffff";
  return { ...s, id, dark: luminance(s.paper) < 0.3 };
}

/** CSS variables consumed by every letter primitive. */
export function styleVars(s: Resolved): CSSProperties {
  return {
    "--c-paper": s.paper, "--c-ink": s.ink, "--c-accent": s.accent, "--c-on-accent": s.onAccent, "--c-wax": s.wax,
    "--c-head": FONTS[s.head].css, "--c-body": FONTS[s.body].css, "--c-sign": FONTS[s.sign].css, "--c-hand": FONTS[handOf(s.id)].css, "--c-hand-scale": FONTS[handOf(s.id)].body,
    "--c-sub": FONTS[isDisplay(s.head) ? s.body : s.head].css,
    "--c-sub-scale": isDisplay(s.head) ? FONTS[s.body].body : FONTS[s.head].head,
    "--c-head-scale": FONTS[s.head].head, "--c-body-scale": FONTS[s.body].body,
    "--c-head-weight": s.headWeight ?? 400, "--c-head-tracking": s.headTracking ?? "normal",
    "--c-head-case": s.headCase === "upper" ? "uppercase" : "none",
    background: s.bg ?? s.paper, color: s.ink, colorScheme: s.dark ? "dark" : "light",
    fontFamily: FONTS[s.body].css, // anything without an explicit face inherits the letter's text face
  } as CSSProperties;
}

/* ───────────── Control shapes (actions & boxes inside a letter) ───────────── */

export const SHAPE: Record<Shape, { action: string; box: string }> = {
  pill: {
    action: "rounded-full border border-[var(--c-accent)] hover:bg-[color-mix(in_srgb,var(--c-accent)_10%,transparent)]",
    box: "rounded-sm border border-[var(--c-accent)]",
  },
  glass: {
    action: "rounded-full border border-white/15 bg-white/[.07] backdrop-blur hover:bg-white/[.12]",
    box: "rounded-2xl border border-white/10 bg-white/[.05] backdrop-blur",
  },
  solid: {
    action: "rounded-full bg-[var(--c-accent)] text-[var(--c-on-accent)] hover:brightness-110",
    box: "rounded-2xl border-2 border-[var(--c-accent)]",
  },
  pixel: {
    action: "rounded-[3px] border-2 border-[var(--c-ink)] shadow-[3px_3px_0_var(--c-ink)] hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_var(--c-ink)]",
    box: "rounded-[3px] border-2 border-[var(--c-ink)] shadow-[3px_3px_0_var(--c-ink)]",
  },
  square: {
    action: "rounded-none border-2 border-[var(--c-accent)] hover:bg-[color-mix(in_srgb,var(--c-accent)_12%,transparent)]",
    box: "rounded-none border-2 border-[var(--c-accent)]",
  },
};

/** Letter corner radius per frame. */
export const RADIUS: Record<Frame, string> = {
  ornate: "rounded-[3px]", rule: "rounded-[3px]", none: "rounded-[3px]", glow: "rounded-[28px]", pixel: "rounded-[5px]", groovy: "rounded-[40px]", soft: "rounded-[28px]",
  window: "rounded-[14px]", draft: "rounded-none", badge: "rounded-[22px]", ticket: "rounded-[3px]", airmail: "rounded-[3px]", stitch: "rounded-[6px]", label: "rounded-[6px]",
  double: "rounded-[2px]", heavy: "rounded-none", comic: "rounded-[2px]", bulbs: "rounded-[22px]", lights: "rounded-[22px]", tile: "rounded-[4px]", fan: "rounded-[3px]", band: "rounded-none",
};

/**
 * What fills the corners outside a letter's radius in an export. A transparent corner composites
 * to white in a chat or a photo app, which tears a dark rounded card. This is the page the guest
 * already sees behind the letter (`#fbf8f1` when the style has no page of its own).
 */
export const exportMat = (s: Resolved) => s.page ?? "#fbf8f1";

/**
 * Style names as people read them. `STYLES[id].name` stays the English one (the API, llms.txt);
 * pages and the editor show this. Names that read the same everywhere (Gatsby, Groovy 80s) aren't listed.
 */
const STYLE_NAMES: Partial<Record<Lang, Partial<Record<StyleId, string>>>> = {
  es: { parchment: "Pergamino", midnight: "Medianoche", botanical: "Botánico", notebook: "Cuaderno", launch: "Neón", ivory: "Marfil", bubblegum: "Chicle", confetti: "Confeti", typewriter: "Máquina de escribir",
    blueprint: "Plano", badge: "Acreditación", ticket: "Entrada", swiss: "Suizo", orbit: "Órbita", airmail: "Correo aéreo", legalpad: "Bloc amarillo", calligraphy: "Caligrafía", watercolor: "Acuarela", gothic: "Gótico", chrome: "Cromo", cinema: "Cine", spooky: "Terror", festive: "Navideño", gingham: "Mantel de cuadros", comic: "Cómic", sunburst: "Rayos de sol", emerald: "Esmeralda", clouds: "Nubes" },
  fr: { parchment: "Parchemin", midnight: "Minuit", botanical: "Botanique", notebook: "Cahier", minimal: "Minimaliste", launch: "Néon", ivory: "Ivoire", brutal: "Brutaliste", bubblegum: "Chewing-gum", confetti: "Confettis", typewriter: "Machine à écrire",
    blueprint: "Plan d’architecte", aurora: "Aurore", ticket: "Billet", swiss: "Suisse", orbit: "Orbite", airmail: "Par avion", legalpad: "Bloc jaune", calligraphy: "Calligraphie", watercolor: "Aquarelle", gothic: "Gothique", cinema: "Cinéma", spooky: "Frissons", festive: "Noël", gingham: "Vichy", comic: "BD", sunburst: "Rayons", editorial: "Magazine", emerald: "Émeraude", clouds: "Nuages" },
  pt: { parchment: "Pergaminho", midnight: "Meia-noite", botanical: "Botânico", notebook: "Caderno", minimal: "Minimalista", ivory: "Marfim", bubblegum: "Chiclete", confetti: "Confete", typewriter: "Máquina de escrever",
    blueprint: "Planta", badge: "Crachá", ticket: "Ingresso", swiss: "Suíço", orbit: "Órbita", airmail: "Via aérea", legalpad: "Bloco amarelo", calligraphy: "Caligrafia", watercolor: "Aquarela", gothic: "Gótico", chrome: "Cromado", western: "Faroeste", cinema: "Cinema", spooky: "Assombrado", festive: "Natalino", gingham: "Xadrez", comic: "Quadrinhos", sunburst: "Raios de sol", emerald: "Esmeralda", clouds: "Nuvens" },
  it: { parchment: "Pergamena", midnight: "Mezzanotte", romance: "Romantico", botanical: "Botanico", notebook: "Quaderno", minimal: "Minimalista", ivory: "Avorio", brutal: "Brutalista", bubblegum: "Gomma da masticare", confetti: "Coriandoli", typewriter: "Macchina da scrivere",
    terminal: "Terminale", blueprint: "Progetto", badge: "Pass", ticket: "Biglietto", swiss: "Svizzero", orbit: "Orbita", airmail: "Posta aerea", legalpad: "Blocco giallo", calligraphy: "Calligrafia", watercolor: "Acquerello", gothic: "Gotico", chrome: "Cromo", tropical: "Tropicale", cinema: "Cinema", spooky: "Brividi", festive: "Natalizio", gingham: "Vichy", comic: "Fumetto", sunburst: "Raggi di sole", editorial: "Rivista", emerald: "Smeraldo", clouds: "Nuvole" },
  de: { parchment: "Pergament", midnight: "Mitternacht", romance: "Romantik", botanical: "Botanisch", notebook: "Notizbuch", ivory: "Elfenbein", bubblegum: "Kaugummi", typewriter: "Schreibmaschine",
    blueprint: "Bauplan", badge: "Namensschild", ticket: "Eintrittskarte", swiss: "Schweizer Stil", airmail: "Luftpost", legalpad: "Gelber Block", calligraphy: "Kalligrafie", kraft: "Kraftpapier", watercolor: "Aquarell", gothic: "Fraktur", chrome: "Chrom", tropical: "Tropisch", cinema: "Kino", spooky: "Gruselig", festive: "Weihnachtlich", gingham: "Picknickdecke", sunburst: "Sonnenstrahlen", editorial: "Magazin", emerald: "Smaragd", clouds: "Wolken" },
};

export const styleName = (id: StyleId, lang: Lang) => STYLE_NAMES[lang]?.[id] ?? STYLES[id].name;
