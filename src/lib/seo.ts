/**
 * Search/agent-facing copy. One place for the words that describe Magic Envelope and each occasion,
 * used by metadata, the /for/<occasion> landing pages, the sitemap and structured data.
 */
import { KINDS, LANGS, type Kind, type Lang } from "./model";
import { LOCALIZED } from "./seo-locales";
import { SITE_URL } from "./site";
import type { StyleId } from "./styles";
import { UI_TEXT } from "./ui";

export type Occasion = { title: string; h1: string; intro: string; styles: StyleId[] };

/** The words a person actually says. An agent matches the request to this list, then uses that preset. */
export const PRESET_FOR: Record<Kind, readonly string[]> = {
  wedding: ["wedding", "boda", "mariage", "casamento", "matrimonio", "Hochzeit"],
  birthday: ["birthday", "cumpleaños", "aniversário", "anniversaire", "compleanno", "Geburtstag"],
  party: ["party", "house party", "fiesta", "fiesta en casa", "quedada", "hangout", "get-together", "movie night", "noche de pelis", "housewarming", "Christmas party", "fiesta de Navidad", "Nochevieja", "fête", "festa", "Houseparty"],
  baby: ["baby shower", "chá de bebê", "babyshower"],
  dinner: ["dinner", "cena", "Christmas dinner", "cena de Navidad", "Friendsgiving", "dîner", "jantar", "Abendessen"],
  graduation: ["graduation", "graduación", "formatura", "remise de diplôme", "laurea", "Abschluss"],
  event: ["event", "evento", "meetup", "cineforum", "cinefórum", "film club", "actividad", "taller", "workshop", "activité"],
  letter: ["letter", "carta", "lettre", "Brief"],
  launch: ["launch", "product launch", "lanzamiento", "beta", "early access", "acceso anticipado", "waitlist", "lista de espera", "VIP", "release", "release party", "listening party", "new single", "nuevo single", "álbum", "album", "estreno", "exhibition", "exposición", "vernissage", "inauguración", "opening", "lancement", "lançamento", "lancio"],
};
export type SiteCopy = { title: string; description: string };

/** Link preview, in the page's language. Pages that set openGraph must list it: Next replaces the whole object. */
export const ogImage = (lang: Lang) => ({ url: lang === "en" ? "/og.png" : `/${lang}/og.png`, width: 1200, height: 630, type: "image/png", alt: `${tagline(lang)} · ${SITE_NAME}` });

export const SITE_NAME = "Magic Envelope";
export const TAGLINE = "Free online invitations";
export const DESCRIPTION =
  "Make free online invitations for weddings, birthdays, parties and more. Each guest sees their name on the envelope and replies in one tap. No account, no ads.";

export const OCCASIONS: Record<Kind, Occasion> = {
  wedding: {
    title: "Free wedding invitations online",
    h1: "Free wedding invitations",
    intro: "Send each guest their own wedding invitation: their name on the envelope, the ceremony and reception times, a map, a dress code moodboard, your gift list and one-tap RSVP.",
    styles: ["parchment", "romance", "deco"],
  },
  birthday: {
    title: "Free birthday invitations online",
    h1: "Free birthday invitations",
    intro: "A birthday invitation that arrives in an envelope with the guest's name, a countdown to the party, the place on a map and one-tap replies.",
    styles: ["notebook", "bubblegum", "confetti"],
  },
  party: {
    title: "Free party invitations online",
    h1: "Free party invitations",
    intro: "A house party, a get-together or a night out: pick a look, add the place, the music and a dress code, and send everyone their own invitation. It can be tonight.",
    styles: ["groovy", "launch", "midnight"],
  },
  baby: {
    title: "Free baby shower invitations online",
    h1: "Free baby shower invitations",
    intro: "Soft, warm baby shower invitations with the date, the place, a gift list and replies straight to your phone.",
    styles: ["bubblegum", "romance", "botanical"],
  },
  dinner: {
    title: "Free dinner invitations online",
    h1: "Free dinner party invitations",
    intro: "Invite people to your table with a letter: the menu or schedule, the address and a simple way to say yes.",
    styles: ["botanical", "ivory", "minimal"],
  },
  graduation: {
    title: "Free graduation party invitations online",
    h1: "Free graduation invitations",
    intro: "Celebrate the milestone: a graduation invitation with a countdown, the place and replies from everyone you want there.",
    styles: ["midnight", "parchment", "launch"],
  },
  event: {
    title: "Free event invitations online",
    h1: "Free event invitations",
    intro: "A film club, a workshop, a talk or a meetup: a clean invitation with the agenda, the place, links and a QR code to check in.",
    styles: ["launch", "minimal", "brutal"],
  },
  launch: {
    title: "Launch, release and opening invitations",
    h1: "Launch invitations",
    intro: "A product launch, a beta, a new single or an exhibition opening: each person gets their own envelope with their name on it, a countdown to the day and the link. It reads like being on the list, not on a mailing list.",
    styles: ["launch", "midnight", "brutal"],
  },
  letter: {
    title: "Write a letter online, free and ready to send",
    h1: "Write a letter online",
    intro: "Some things only fit in a letter. Write it, choose the paper and send it: it opens like real mail, and you can print it too.",
    styles: ["parchment", "typewriter", "ivory"],
  },
};

/* ───────────── Languages ───────────── */

export const siteCopy = (lang: Lang): SiteCopy =>
  lang === "en" ? { title: `${TAGLINE} · ${SITE_NAME}`, description: DESCRIPTION } : LOCALIZED[lang].site;

/** What the app is, in a few words: the home page's title. */
export const tagline = (lang: Lang) => UI_TEXT[lang].site.tagline;

export const occasionCopy = (lang: Lang, kind: Kind): Occasion => (lang === "en" ? OCCASIONS[kind] : LOCALIZED[lang].occasions[kind]);

/** English lives at the root (/, /for/wedding); other languages under their code with native slugs. */
export const homePath = (lang: Lang) => (lang === "en" ? "/" : `/${lang}`);
export const faqPath = (lang: Lang) => (lang === "en" ? "/faq" : `/${lang}/faq`);
export const occasionPath = (lang: Lang, kind: Kind) => (lang === "en" ? `/for/${kind}` : `/${lang}/${LOCALIZED[lang].slugs[kind]}`);

export const kindFromSlug = (lang: Exclude<Lang, "en">, slug: string) =>
  KINDS.find((k) => LOCALIZED[lang].slugs[k] === slug) ?? null;

/** hreflang links for a page that exists in every language (x-default is the English one). */
export function languageAlternates(path: (l: Lang) => string, lang: Lang) {
  const languages: Record<string, string> = Object.fromEntries(LANGS.map((l) => [l, path(l)]));
  languages["x-default"] = path("en");
  return { canonical: path(lang), languages };
}

/**
 * Structured data for the home page: a free web app, in this language. The rating is the real one
 * people leave after sending a letter, shown once there are enough of them to mean something.
 */
export const siteJsonLd = (lang: Lang, rating?: { count: number; average: number }) => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}${homePath(lang)}`,
  description: `${tagline(lang)}. ${UI_TEXT[lang].site.noAds}.`, // as the page says it
  inLanguage: lang,
  applicationCategory: "LifestyleApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: "Jaime Alonso", url: "https://jaimealonso.dev" },
  potentialAction: { "@type": "CreateAction", target: `${SITE_URL}/new` },
  ...(rating && rating.count >= 3
    ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), ratingCount: rating.count, bestRating: 5, worstRating: 1 } }
    : {}),
});
