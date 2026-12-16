/**
 * Every public address, small enough for client code. English lives at the root (/, /for/wedding); other
 * languages under their code with native slugs (what people search, not translations of ids).
 */
import { LANGS } from "./model";
import type { Kind, Lang } from "./model";

/** Occasions with a page of their own: the ones with something to say that no other page says. */
export const PAGED = [
  "event", "launch", "letter", "party", "meetup", "hackathon", "demoday", "workshop", "webinar", "opening", "booklaunch",
  "loveletter", "thanks", "futureself", "ask", "housewarming", "dinner", "christmas", "halloween",
  "birthday", "wedding", "savethedate", "baby", "baptism", "communion", "quinceanera", "graduation",
] as const satisfies Kind[];
export type PagedKind = (typeof PAGED)[number];
/** A custom some of these languages don't share gets no page in the others. */
const ONLY: Partial<Record<PagedKind, readonly Lang[]>> = { quinceanera: ["en", "es", "pt"] };
export const langsOf = (k: PagedKind): readonly Lang[] => ONLY[k] ?? LANGS;
export const hasPage = (k: Kind, lang?: Lang): k is PagedKind => (PAGED as readonly Kind[]).includes(k) && (!lang || langsOf(k as PagedKind).includes(lang));
export const pagedIn = (lang: Lang) => PAGED.filter((k) => hasPage(k, lang));

const SLUGS: Record<Exclude<Lang, "en">, Partial<Record<PagedKind, string>>> = {
  es: {
    event: "invitaciones-para-eventos", launch: "invitaciones-lanzamiento", letter: "carta-online", party: "invitaciones-de-fiesta", birthday: "invitaciones-de-cumpleanos", wedding: "invitaciones-de-boda", dinner: "invitaciones-para-cena", graduation: "invitaciones-de-graduacion", baby: "invitaciones-baby-shower",
    meetup: "invitaciones-meetup", hackathon: "invitaciones-hackathon", demoday: "invitaciones-demo-day", workshop: "invitaciones-para-talleres", webinar: "invitaciones-webinar", opening: "invitaciones-de-inauguracion", booklaunch: "invitaciones-presentacion-de-libro", loveletter: "carta-de-amor", thanks: "carta-de-agradecimiento", futureself: "carta-a-mi-yo-del-futuro", ask: "quieres-ser-mi-madrina", housewarming: "invitaciones-para-estrenar-casa", christmas: "invitaciones-de-navidad", halloween: "invitaciones-de-halloween", savethedate: "save-the-date", baptism: "invitaciones-de-bautizo", communion: "invitaciones-de-comunion", quinceanera: "invitaciones-de-xv-anos",
  },
  fr: {
    event: "invitation-evenement", launch: "invitation-lancement", letter: "lettre-en-ligne", party: "invitation-fete", birthday: "invitation-anniversaire", wedding: "faire-part-mariage", dinner: "invitation-diner", graduation: "invitation-remise-diplome", baby: "invitation-baby-shower",
    meetup: "invitation-meetup", hackathon: "invitation-hackathon", demoday: "invitation-demo-day", workshop: "invitation-atelier", webinar: "invitation-webinaire", opening: "invitation-inauguration", booklaunch: "invitation-lancement-de-livre", loveletter: "lettre-d-amour", thanks: "lettre-de-remerciement", futureself: "lettre-a-mon-moi-du-futur", ask: "veux-tu-etre-mon-temoin", housewarming: "invitation-pendaison-de-cremaillere", christmas: "invitation-noel", halloween: "invitation-halloween", savethedate: "save-the-date", baptism: "invitation-bapteme", communion: "invitation-communion",
  },
  pt: {
    event: "convites-para-eventos", launch: "convites-lancamento", letter: "carta-online", party: "convites-de-festa", birthday: "convites-de-aniversario", wedding: "convites-de-casamento", dinner: "convites-para-jantar", graduation: "convites-de-formatura", baby: "convites-cha-de-bebe",
    meetup: "convites-para-meetup", hackathon: "convites-para-hackathon", demoday: "convites-para-demo-day", workshop: "convites-para-oficinas", webinar: "convites-para-webinar", opening: "convites-de-inauguracao", booklaunch: "convites-lancamento-de-livro", loveletter: "carta-de-amor", thanks: "carta-de-agradecimento", futureself: "carta-para-o-meu-eu-do-futuro", ask: "quer-ser-minha-madrinha", housewarming: "convites-cha-de-casa-nova", christmas: "convites-de-natal", halloween: "convites-de-halloween", savethedate: "save-the-date", baptism: "convites-de-batizado", communion: "convites-de-primeira-comunhao", quinceanera: "convites-de-15-anos",
  },
  it: {
    event: "inviti-eventi", launch: "inviti-lancio", letter: "lettera-online", party: "inviti-festa", birthday: "inviti-compleanno", wedding: "partecipazioni-matrimonio", dinner: "inviti-cena", graduation: "inviti-laurea", baby: "inviti-baby-shower",
    meetup: "inviti-meetup", hackathon: "inviti-hackathon", demoday: "inviti-demo-day", workshop: "inviti-laboratori", webinar: "inviti-webinar", opening: "inviti-inaugurazione", booklaunch: "inviti-presentazione-libro", loveletter: "lettera-d-amore", thanks: "lettera-di-ringraziamento", futureself: "lettera-al-me-del-futuro", ask: "vuoi-essere-la-mia-testimone", housewarming: "inviti-inaugurazione-casa", christmas: "inviti-di-natale", halloween: "inviti-halloween", savethedate: "save-the-date", baptism: "inviti-battesimo", communion: "inviti-comunione",
  },
  de: {
    event: "event-einladungen", launch: "einladung-launch", letter: "brief-online", party: "partyeinladungen", birthday: "geburtstagseinladungen", wedding: "hochzeitseinladungen", dinner: "einladung-zum-essen", graduation: "einladung-abschlussfeier", baby: "babyparty-einladungen",
    meetup: "meetup-einladungen", hackathon: "hackathon-einladungen", demoday: "demo-day-einladungen", workshop: "workshop-einladungen", webinar: "webinar-einladungen", opening: "einladung-zur-eroeffnung", booklaunch: "einladung-buchpremiere", loveletter: "liebesbrief", thanks: "dankesbrief", futureself: "brief-an-mein-zukuenftiges-ich", ask: "willst-du-meine-trauzeugin-sein", housewarming: "einladung-einweihungsparty", christmas: "einladung-weihnachtsfeier", halloween: "halloween-einladungen", savethedate: "save-the-date", baptism: "taufeinladungen", communion: "einladung-erstkommunion",
  },
};

export const homePath = (lang: Lang) => (lang === "en" ? "/" : `/${lang}`);
export const faqPath = (lang: Lang) => (lang === "en" ? "/faq" : `/${lang}/faq`);
const INDEX: Record<Lang, string> = { en: "/for", es: "/es/ocasiones", fr: "/fr/occasions", pt: "/pt/ocasioes", it: "/it/occasioni", de: "/de/anlaesse" };
const GALLERY: Record<Lang, string> = { en: "/styles", es: "/es/estilos", fr: "/fr/styles", pt: "/pt/estilos", it: "/it/stili", de: "/de/stile" };
const PRIVACY: Record<Lang, string> = { en: "/privacy", es: "/es/privacidad", fr: "/fr/confidentialite", pt: "/pt/privacidade", it: "/it/privacy", de: "/de/datenschutz" };
export const privacyPath = (lang: Lang) => PRIVACY[lang];
/** Every occasion, and every style, to look through. */
export const indexPath = (lang: Lang) => INDEX[lang];
export const galleryPath = (lang: Lang) => GALLERY[lang];
/** An occasion's page; in a language that has none, the list of them all. */
export const occasionPath = (lang: Lang, kind: PagedKind) => (!hasPage(kind, lang) ? INDEX[lang] : lang === "en" ? `/for/${kind}` : `/${lang}/${SLUGS[lang][kind]}`);
/** Where to read about an occasion: its page, or the list of them all when it has none. */
export const guidePath = (lang: Lang, kind: Kind) => (hasPage(kind, lang) ? occasionPath(lang, kind) : INDEX[lang]);
export const kindFromSlug = (lang: Exclude<Lang, "en">, slug: string) => pagedIn(lang).find((k) => SLUGS[lang][k] === slug) ?? null;
