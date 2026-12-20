/** How many different pictures a letter can have. Each one is written down when the letter is saved. */
export const MAX_PICTURES = 100;

const ours = (address: string) => [...address.matchAll(/\/api\/file\/([\w-]{1,80}\.\w{1,5})(?!\w)/g)].map((m) => m[1]);

/**
 * The addresses in the fields that draw a picture (or play a video), wherever they are in a letter (the envelope and letters from
 * older versions too). An address written in a text or a link is only text: it draws nothing, so it doesn't count,
 * doesn't keep a picture and doesn't let go of one.
 */
function addresses(letter: unknown): string[] {
  const found: string[] = [];
  const look = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    const shown = o.type === "image" || o.type === "video" || (o.type === "surprise" && (o.content === "image" || o.content === "video"));
    const address = shown ? o.src : o.kind === "image" ? o.value : null;
    if (typeof address === "string" && address.trim()) found.push(address.trim());
    // a video's still
    if ((o.type === "video" || o.type === "surprise") && typeof o.poster === "string" && o.poster.trim()) found.push(o.poster.trim());
    // a stamp's, a lining's or what a foil hides: { image }
    if (typeof o.image === "string" && o.image.trim()) found.push(o.image.trim());
    for (const inside of Object.values(o)) look(inside);
  };
  look(letter);
  return found;
}

/** File names of the pictures of ours a letter shows, each once, however their address is written. */
export const picturesOf = (letter: unknown) => [...new Set(addresses(letter).flatMap(ours))];

/** Different pictures in a letter, ours and from other sites. */
export const countPictures = (letter: unknown) =>
  new Set(addresses(letter).flatMap((a) => { const names = ours(a); return names.length ? names : [a]; })).size;

/** Too many to save? A letter from before this limit can still be changed, as long as it doesn't get more. */
export function tooManyPictures(letter: unknown, stored?: unknown) {
  const n = countPictures(letter);
  return n > MAX_PICTURES && n > countPictures(stored);
}
