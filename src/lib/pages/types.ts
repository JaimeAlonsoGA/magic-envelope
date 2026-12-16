import type { Kind } from "../model";
import type { PagedKind } from "../paths";

/** What an occasion's page says and no other page does: wordings to copy, and answers about that very thing. */
export type Own = {
  words: [string, string, string];
  qa: [q: string, a: string][];
};
/** The first nine pages keep their title and three examples elsewhere (lib/seo.ts, lib/samples.ts). */
export type First = "event" | "launch" | "letter" | "party" | "birthday" | "wedding" | "dinner" | "graduation" | "baby";
/** The rest bring everything: how people search for it, and one believable example. */
export type Full = Own & {
  title: string; h1: string; intro: string;
  /** Title, text, signature and, when there is somewhere to go, the place and its address. */
  example: [title: string, text: string, sign: string, place?: string, address?: string];
};
export type Later = Exclude<PagedKind, First>;
export type Pages = { [K in First]: Own } & { [K in Later]?: Full };
export type { Kind };
