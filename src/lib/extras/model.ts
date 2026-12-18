/**
 * What an envelope can have besides what closes it, as stored with the letter: a lining seen as the flap lifts,
 * confetti that bursts out, and a foil to scratch before it opens. Each one is optional: a letter without it opens
 * exactly as it did before it existed. The stamp is the envelope's own `front-tr` block (lib/model.ts StampBlock).
 * On its own because the model checks it before anything else is loaded.
 */
import { z } from "zod";

const src = z.string().trim().min(1).max(2000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/).optional();

/** Patterns a lining can have. `art`: the occasion's own drawings as wrapping paper. */
export const PATTERNS = ["marble", "comb", "waves", "deco", "aurora", "dots", "art"] as const;
export type Pattern = (typeof PATTERNS)[number];
/** Inside the envelope: a pattern, or a picture (named like a picture block, so it is looked after like one). */
export const Lining = z.union([z.object({ pattern: z.enum(PATTERNS) }).strict(), z.object({ image: src }).strict()]);
export type Lining = z.infer<typeof Lining>;

/** Bits of paper that burst out as the flap lifts. `art`: the occasion's own drawings among them. */
export const Confetti = z.union([z.boolean(), z.literal("art")]);
export type Confetti = z.infer<typeof Confetti>;

/** A round foil on the flap: rubbed off, it shows the day, the occasion's drawing or a picture, and then it opens. */
export const SCRATCH_UNDER = ["date", "art"] as const;
export const Scratch = z.object({
  under: z.union([z.enum(SCRATCH_UNDER), z.object({ image: src }).strict()]).optional(),
  color,
});
export type Scratch = z.infer<typeof Scratch>;
