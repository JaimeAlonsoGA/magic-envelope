import { tooManyPictures } from "./pictures";

/**
 * How big a whole letter can be, in characters, its words and everything around them: about 40,000 words. Each text
 * has its own limit too (lib/model.ts), but sixty of those would be a page of three megabytes.
 */
export const MAX_LETTER = 250_000;

export const letterSize = (letter: unknown) => JSON.stringify(letter ?? "").length;

/** Why a letter can't be saved. One from before these limits can still be changed, as long as it doesn't grow. */
export function refusal(letter: unknown, stored?: unknown): "pictures" | "long" | null {
  if (tooManyPictures(letter, stored)) return "pictures";
  const n = letterSize(letter);
  return n > MAX_LETTER && n > letterSize(stored) ? "long" : null;
}
