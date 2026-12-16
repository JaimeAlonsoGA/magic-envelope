import "server-only";
import type { FontId } from "./styles";

/** Google Fonts families behind the app's font ids (the same faces next/font loads in the layout). */
const FAMILY: Record<FontId, string> = {
  medieval: "MedievalSharp", fell: "IM Fell English", playfair: "Playfair Display", kalam: "Kalam", inter: "Inter",
  grotesk: "Space Grotesk", monoton: "Monoton", righteous: "Righteous", pixel: "Press Start 2P", vt323: "VT323",
  cinzel: "Cinzel", fredoka: "Fredoka", courier: "Courier Prime", bebas: "Bebas Neue",
  mono: "JetBrains Mono", unbounded: "Unbounded", syne: "Syne", orbitron: "Orbitron", bungee: "Bungee", jost: "Jost", caveat: "Caveat", aurore: "La Belle Aurore", patrick: "Patrick Hand", pinyon: "Pinyon Script", cormorant: "Cormorant Garamond", fraktur: "UnifrakturCook", pacifico: "Pacifico", lobster: "Lobster", rye: "Rye", limelight: "Limelight", creepster: "Creepster", xmas: "Mountains of Christmas", bangers: "Bangers", shrikhand: "Shrikhand", bodoni: "Bodoni Moda", dmserif: "DM Serif Display",
};

/**
 * One font, subset to the text being drawn, as TTF for next/og (Google serves TTF to clients that
 * don't ask for WOFF2). Cached by fetch; null when unavailable so the image still renders.
 */
export async function ogFont(font: FontId, text: string, weight: 400 | 600 = 400) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(FAMILY[font])}${weight === 400 ? "" : `:wght@${weight}`}&text=${encodeURIComponent(text)}`, { cache: "force-cache" })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return { name: font, data: await (await fetch(url, { cache: "force-cache" })).arrayBuffer(), style: "normal" as const, weight };
  } catch {
    return null;
  }
}
