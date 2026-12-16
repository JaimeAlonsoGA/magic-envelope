/**
 * Search/agent-facing copy. One place for the words that describe Magic Envelope and each occasion,
 * used by metadata, the /for/<occasion> landing pages, the sitemap and structured data.
 */
import type { Metadata } from "next";
import { LANGS, type Lang } from "./model";
import { fullPage } from "./pages";
import type { First } from "./pages/types";
import { homePath, privacyPath, type PagedKind } from "./paths";
import { COMPLETE, PRIVACY } from "./privacy";
import { LOCALIZED } from "./seo-locales";
import { SITE_URL } from "./site";
import { UI_TEXT } from "./ui";

export type Occasion = { title: string; h1: string; intro: string };

export type SiteCopy = { title: string; description: string };

/** Link preview, in the page's language. Pages that set openGraph must list it: Next replaces the whole object. */
export const ogImage = (lang: Lang) => ({ url: lang === "en" ? "/og.png" : `/${lang}/og.png`, width: 1200, height: 630, type: "image/png", alt: `${tagline(lang)} · ${SITE_NAME}` });

export const SITE_NAME = "Magic Envelope";
export const TAGLINE = "Free online invitations";
export const TITLE = "Free online invitations for events, launches and parties";
export const DESCRIPTION =
  "Make free online invitations and letters for events, launches and parties. Each guest sees their name on the envelope and replies in one tap. No account, no ads.";

export const OCCASIONS: Record<First, Occasion> = {
  wedding: {
    title: "Free wedding invitations online",
    h1: "Free wedding invitations",
    intro: "Send each guest their own wedding invitation: their name on the envelope, the ceremony and reception times, a map, a dress code moodboard, your gift list and one-tap RSVP.",
  },
  birthday: {
    title: "Free birthday invitations online",
    h1: "Free birthday invitations",
    intro: "A birthday invitation that arrives in an envelope with the guest's name, a countdown to the party, the place on a map and one-tap replies.",
  },
  party: {
    title: "Free party invitations online",
    h1: "Free party invitations",
    intro: "A house party, a get-together or a night out: pick a look, add the place, the music and a dress code, and send everyone their own invitation. It can be tonight.",
  },
  baby: {
    title: "Free baby shower invitations online",
    h1: "Free baby shower invitations",
    intro: "Soft, warm baby shower invitations with the date, the place, a gift list and replies straight to your phone.",
  },
  dinner: {
    title: "Free dinner invitations online",
    h1: "Free dinner party invitations",
    intro: "Invite people to your table with a letter: the menu or schedule, the address and a simple way to say yes.",
  },
  graduation: {
    title: "Free graduation party invitations online",
    h1: "Free graduation invitations",
    intro: "Celebrate the milestone: a graduation invitation with a countdown, the place and replies from everyone you want there.",
  },
  event: {
    title: "Free event invitations online",
    h1: "Free event invitations",
    intro: "A film club, a workshop, a talk or a meetup: a clean invitation with the agenda, the place, links and a QR code to check in.",
  },
  launch: {
    title: "Launch, release and opening invitations",
    h1: "Launch invitations",
    intro: "A product launch, a beta, a new single or an exhibition opening: each person gets their own envelope with their name on it, a countdown to the day and the link. It reads like being on the list, not on a mailing list.",
  },
  letter: {
    title: "Write a letter online, free and ready to send",
    h1: "Write a letter online",
    intro: "Some things only fit in a letter. Write it, choose the paper and send it: it opens like real mail, and you can print it too.",
  },
};

/* ───────────── Languages ───────────── */

export const siteCopy = (lang: Lang): SiteCopy =>
  lang === "en" ? { title: `${TITLE} · ${SITE_NAME}`, description: DESCRIPTION } : LOCALIZED[lang].site;

/** What the app is, in a few words: the home page's title. */
export const tagline = (lang: Lang) => UI_TEXT[lang].site.tagline;

export const occasionCopy = (lang: Lang, kind: PagedKind): Occasion =>
  fullPage(lang, kind) ?? (lang === "en" ? OCCASIONS : LOCALIZED[lang].occasions)[kind as First];

/** hreflang links for a page, in the languages it exists in (x-default is the English one). */
export function languageAlternates(path: (l: Lang) => string, lang: Lang, langs: readonly Lang[] = LANGS) {
  const languages: Record<string, string> = Object.fromEntries(langs.map((l) => [l, path(l)]));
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

/** A public page's metadata, from its own title and first paragraph. */
export const pageMeta = (lang: Lang, o: { title: string; intro: string }, alternates: ReturnType<typeof languageAlternates>): Metadata => ({
  title: o.title,
  description: o.intro,
  alternates,
  openGraph: { type: "website", siteName: SITE_NAME, title: `${o.title} · ${SITE_NAME}`, description: o.intro, url: alternates.canonical, locale: lang, images: [ogImage(lang)] },
});

/** The privacy page's: out of search results while it has gaps. */
export const privacyMeta = (lang: Lang): Metadata => ({
  ...pageMeta(lang, PRIVACY[lang], languageAlternates(privacyPath, lang)),
  ...(!COMPLETE && { robots: { index: false, follow: true } }),
});
