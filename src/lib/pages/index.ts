/**
 * What each occasion's page says that no other page says. Server only: six languages of it would be a lot to send
 * to a phone for one page. An occasion with nothing of its own to say gets no page (lib/paths.ts `PAGED`); it is
 * still in the app and in the list of occasions.
 */
import type { Lang } from "../model";
import type { PagedKind } from "../paths";
import { de } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { pt } from "./pt";
import type { Full, Own, Pages } from "./types";

const ALL: Record<Lang, Pages> = { en, es, fr, pt, it, de };

export const ownWords = (lang: Lang, kind: PagedKind): Own => ALL[lang][kind] ?? ALL.en[kind]!;
/** The pages that bring their own title and example (the first nine have theirs in lib/seo.ts and lib/samples.ts). */
export const fullPage = (lang: Lang, kind: PagedKind): Full | null => {
  const p = ALL[lang][kind] ?? ALL.en[kind];
  return p && "example" in p ? (p as Full) : null;
};
