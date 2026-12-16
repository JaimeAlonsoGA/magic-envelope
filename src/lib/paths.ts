/**
 * Every public address, small enough for client code. English lives at the root (/, /for/wedding); other
 * languages under their code with native slugs (what people search, not translations of ids).
 */
import type { Kind, Lang } from "./model";

/** Occasions with a page of their own: the ones with something to say that no other page says. */
export const PAGED = ["event", "launch", "letter", "party", "birthday", "wedding", "dinner", "graduation", "baby"] as const satisfies Kind[];
export type PagedKind = (typeof PAGED)[number];
export const hasPage = (k: Kind): k is PagedKind => (PAGED as readonly Kind[]).includes(k);

const SLUGS: Record<Exclude<Lang, "en">, Record<PagedKind, string>> = {
  es: {
    event: "invitaciones-para-eventos", launch: "invitaciones-lanzamiento", letter: "carta-online", party: "invitaciones-de-fiesta", birthday: "invitaciones-de-cumpleanos", wedding: "invitaciones-de-boda", dinner: "invitaciones-para-cena", graduation: "invitaciones-de-graduacion", baby: "invitaciones-baby-shower",
  },
  fr: {
    event: "invitation-evenement", launch: "invitation-lancement", letter: "lettre-en-ligne", party: "invitation-fete", birthday: "invitation-anniversaire", wedding: "faire-part-mariage", dinner: "invitation-diner", graduation: "invitation-remise-diplome", baby: "invitation-baby-shower",
  },
  pt: {
    event: "convites-para-eventos", launch: "convites-lancamento", letter: "carta-online", party: "convites-de-festa", birthday: "convites-de-aniversario", wedding: "convites-de-casamento", dinner: "convites-para-jantar", graduation: "convites-de-formatura", baby: "convites-cha-de-bebe",
  },
  it: {
    event: "inviti-eventi", launch: "inviti-lancio", letter: "lettera-online", party: "inviti-festa", birthday: "inviti-compleanno", wedding: "partecipazioni-matrimonio", dinner: "inviti-cena", graduation: "inviti-laurea", baby: "inviti-baby-shower",
  },
  de: {
    event: "event-einladungen", launch: "einladung-launch", letter: "brief-online", party: "partyeinladungen", birthday: "geburtstagseinladungen", wedding: "hochzeitseinladungen", dinner: "einladung-zum-essen", graduation: "einladung-abschlussfeier", baby: "babyparty-einladungen",
  },
};

export const homePath = (lang: Lang) => (lang === "en" ? "/" : `/${lang}`);
export const faqPath = (lang: Lang) => (lang === "en" ? "/faq" : `/${lang}/faq`);
export const occasionPath = (lang: Lang, kind: PagedKind) => (lang === "en" ? `/for/${kind}` : `/${lang}/${SLUGS[lang][kind]}`);
/** Where to read about an occasion: its page, or the home page when it has none. */
export const guidePath = (lang: Lang, kind: Kind) => (hasPage(kind) ? occasionPath(lang, kind) : homePath(lang));
export const kindFromSlug = (lang: Exclude<Lang, "en">, slug: string) => PAGED.find((k) => SLUGS[lang][k] === slug) ?? null;
