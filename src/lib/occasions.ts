/**
 * What people make here: each occasion's place in the list, icon, seal, starting blocks, the styles that suit it
 * and the words people use for it. Its texts are in lib/presets.ts, its public page (if it has one) in lib/pages.
 * Order is the order people see everywhere: the four leads first, then the rest by group.
 */
import type { BlockType, Kind } from "./model";
import type { StyleId } from "./styles";

export const GROUPS = ["leads", "work", "culture", "letters", "home", "family"] as const;
export type Group = (typeof GROUPS)[number];

type Occasion = {
  group: Group; emoji: string; seal: string; blocks: BlockType[];
  /** Best first: the first one is what it starts with. */
  styles: StyleId[];
  /** Words a person actually says, in any language, beyond the occasion's own name. Search and agents match them. */
  match: string[];
};

export const OCCASION: Record<Kind, Occasion> = {
  /* ── leads ── */
  event: {
    group: "leads", emoji: "📣", seal: "icon:star", blocks: ["heading", "text", "date", "place", "agenda", "link", "qr", "rsvp"], styles: ["launch", "minimal", "brutal", "badge", "swiss", "blueprint"],
    match: ["event", "evento", "événement", "Veranstaltung", "talk", "charla", "networking", "afterwork", "activity", "actividad", "activité", "book club", "club de lectura"],
  },
  launch: {
    // what people send for a launch: a few words, the date it drops, and the link (no venue: most are online)
    group: "leads", emoji: "🚀", seal: "icon:crown", blocks: ["image", "heading", "text", "countdown", "link", "signature", "reply"], styles: ["launch", "midnight", "brutal", "aurora", "orbit", "chrome"],
    match: ["product launch", "lanzamiento", "lancement", "lançamento", "lancio", "beta", "early access", "acceso anticipado", "waitlist", "lista de espera", "VIP", "release", "new single", "nuevo single", "album", "álbum", "premiere", "estreno"],
  },
  letter: {
    group: "leads", emoji: "✉️", seal: "icon:heart", blocks: ["heading", "text", "divider", "signature", "reply"], styles: ["parchment", "typewriter", "ivory", "airmail", "legalpad", "calligraphy"],
    match: ["letter", "carta", "lettre", "lettera", "Brief", "note", "nota"],
  },
  party: {
    group: "leads", emoji: "🎉", seal: "icon:cheers", blocks: ["heading", "image", "text", "date", "place", "dress", "music", "rsvp"], styles: ["groovy", "launch", "midnight", "tropical", "chrome", "sunburst"],
    match: ["party", "fiesta", "fête", "festa", "house party", "fiesta en casa", "quedada", "get-together", "New Year's Eve", "Nochevieja", "réveillon", "Silvester", "pool party"],
  },
  /* ── work and tech ── */
  meetup: {
    group: "work", emoji: "💬", seal: "icon:star", blocks: ["heading", "text", "date", "place", "agenda", "link", "rsvp"], styles: ["badge", "terminal", "swiss", "minimal", "aurora", "brutal"],
    match: ["meetup", "user group", "community", "comunidad", "tech talks", "encuentro", "Stammtisch"],
  },
  hackathon: {
    group: "work", emoji: "💻", seal: "icon:code", blocks: ["heading", "text", "countdown", "date", "place", "agenda", "link", "rsvp"], styles: ["terminal", "pocket", "orbit", "brutal", "blueprint", "launch"],
    match: ["hackathon", "hackatón", "game jam", "build weekend", "maratón de programación"],
  },
  demoday: {
    group: "work", emoji: "📈", seal: "icon:crown", blocks: ["heading", "text", "date", "place", "agenda", "link", "rsvp"], styles: ["aurora", "launch", "badge", "swiss", "orbit", "minimal"],
    match: ["demo day", "pitch night", "investors", "inversores", "startups", "showcase", "aceleradora"],
  },
  workshop: {
    group: "work", emoji: "🛠️", seal: "icon:flower", blocks: ["image", "heading", "text", "date", "place", "agenda", "rsvp"], styles: ["blueprint", "kraft", "bauhaus", "notebook", "swiss", "botanical"],
    match: ["workshop", "taller", "atelier", "oficina", "laboratorio", "class", "curso", "masterclass"],
  },
  webinar: {
    group: "work", emoji: "🎥", seal: "icon:star", blocks: ["heading", "text", "date", "agenda", "link", "rsvp"], styles: ["minimal", "aurora", "badge", "launch", "swiss", "terminal"],
    match: ["webinar", "online talk", "charla online", "live stream", "directo", "Zoom", "online event"],
  },
  conference: {
    group: "work", emoji: "🎤", seal: "icon:star", blocks: ["heading", "text", "date", "place", "agenda", "link", "qr", "rsvp"], styles: ["badge", "swiss", "minimal", "launch", "aurora", "blueprint"],
    match: ["conference", "congreso", "conferencia", "summit", "congrès", "congresso", "Konferenz", "Tagung", "jornadas"],
  },
  offsite: {
    group: "work", emoji: "🏕️", seal: "icon:sun", blocks: ["heading", "text", "date", "place", "agenda", "dress", "rsvp"], styles: ["kraft", "notebook", "badge", "sunburst", "botanical", "blueprint"],
    match: ["offsite", "team building", "retreat", "company dinner", "cena de empresa", "séminaire", "Teamevent", "team event"],
  },
  farewell: {
    group: "work", emoji: "👋", seal: "icon:heart", blocks: ["heading", "image", "text", "date", "place", "rsvp", "signature"], styles: ["airmail", "notebook", "sunburst", "kraft", "ticket", "typewriter"],
    match: ["farewell", "leaving drinks", "despedida", "pot de départ", "festa d'addio", "Abschied", "going away", "bon voyage"],
  },
  retirement: {
    group: "work", emoji: "🎣", seal: "icon:cheers", blocks: ["heading", "image", "text", "date", "place", "gift", "rsvp", "signature"], styles: ["emerald", "azulejo", "ivory", "sunburst", "botanical", "typewriter"],
    match: ["retirement", "jubilación", "départ à la retraite", "aposentadoria", "pensionamento", "Ruhestand", "Rente"],
  },
  /* ── culture ── */
  opening: {
    group: "culture", emoji: "🔑", seal: "icon:star", blocks: ["image", "heading", "text", "date", "place", "rsvp", "signature"], styles: ["swiss", "deco", "minimal", "cinema", "bauhaus", "emerald"],
    match: ["opening", "grand opening", "inauguración", "inauguration", "inauguração", "inaugurazione", "Eröffnung", "new shop", "new restaurant", "apertura"],
  },
  exhibition: {
    group: "culture", emoji: "🖼️", seal: "icon:flower", blocks: ["image", "heading", "text", "date", "place", "agenda", "link", "rsvp"], styles: ["bauhaus", "minimal", "swiss", "editorial", "watercolor", "brutal"],
    match: ["exhibition", "exposición", "exposition", "vernissage", "exposição", "mostra", "Ausstellung", "art show", "gallery", "galería"],
  },
  concert: {
    group: "culture", emoji: "🎸", seal: "icon:note", blocks: ["image", "heading", "text", "date", "place", "music", "link", "rsvp"], styles: ["ticket", "gothic", "groovy", "chrome", "cinema", "brutal"],
    match: ["concert", "concierto", "gig", "show", "recital", "listening party", "concerto", "Konzert", "jam session"],
  },
  booklaunch: {
    group: "culture", emoji: "📚", seal: "icon:flower", blocks: ["image", "heading", "text", "date", "place", "agenda", "link", "rsvp", "signature"], styles: ["typewriter", "gothic", "ivory", "editorial", "kraft", "minimal"],
    match: ["book launch", "presentación de libro", "reading", "lectura", "lancement de livre", "dédicace", "lançamento de livro", "presentazione libro", "Lesung", "Buchpremiere"],
  },
  movienight: {
    group: "culture", emoji: "🍿", seal: "icon:star", blocks: ["image", "heading", "text", "date", "place", "rsvp"], styles: ["cinema", "ticket", "deco", "spooky", "midnight", "pocket"],
    match: ["movie night", "noche de pelis", "noche de cine", "film club", "cineforum", "cinefórum", "ciné-club", "cineclube", "Filmabend", "screening"],
  },
  /* ── letters ── */
  loveletter: {
    group: "letters", emoji: "💌", seal: "icon:heart", blocks: ["heading", "text", "music", "divider", "signature", "reply"], styles: ["airmail", "romance", "calligraphy", "typewriter", "watercolor", "parchment"],
    match: ["love letter", "carta de amor", "lettre d'amour", "lettera d'amore", "Liebesbrief", "Valentine", "San Valentín", "I love you"],
  },
  thanks: {
    group: "letters", emoji: "🙏", seal: "icon:flower", blocks: ["heading", "text", "image", "signature", "reply"], styles: ["botanical", "watercolor", "calligraphy", "legalpad", "kraft", "ivory"],
    match: ["thank you", "gracias", "agradecimiento", "merci", "remerciement", "obrigado", "agradecimento", "grazie", "ringraziamento", "Danke", "Dankeskarte"],
  },
  apology: {
    group: "letters", emoji: "🕊️", seal: "icon:heart", blocks: ["heading", "text", "signature", "reply"], styles: ["legalpad", "typewriter", "minimal", "airmail", "calligraphy", "notebook"],
    match: ["apology", "sorry", "perdón", "disculpa", "excuses", "pardon", "desculpa", "scusa", "Entschuldigung"],
  },
  futureself: {
    group: "letters", emoji: "⏳", seal: "icon:moon", blocks: ["heading", "date", "text", "divider", "signature", "reply"], styles: ["typewriter", "midnight", "legalpad", "orbit", "parchment", "airmail"],
    match: ["letter to my future self", "carta a mi yo del futuro", "time capsule", "cápsula del tiempo", "open on a date", "open when", "lettre à mon futur moi", "Brief an mich selbst"],
  },
  santa: {
    group: "letters", emoji: "🎅", seal: "icon:snowflake", blocks: ["heading", "text", "divider", "signature", "reply"], styles: ["festive", "notebook", "parchment", "clouds", "airmail", "legalpad"],
    match: ["letter to Santa", "carta a Papá Noel", "carta a los Reyes Magos", "lettre au Père Noël", "carta para o Papai Noel", "letterina a Babbo Natale", "Wunschzettel", "Christkind"],
  },
  ask: {
    group: "letters", emoji: "🫶", seal: "icon:ring", blocks: ["heading", "text", "image", "signature", "reply"], styles: ["watercolor", "romance", "editorial", "calligraphy", "botanical", "clouds"],
    match: ["will you be my bridesmaid", "quieres ser mi dama de honor", "best man", "godparent", "padrino", "madrina", "témoin", "parrain", "marraine", "padrinhos", "testimone", "Trauzeugin", "Patentante"],
  },
  /* ── at home ── */
  housewarming: {
    group: "home", emoji: "🏡", seal: "icon:sparkle", blocks: ["heading", "image", "text", "date", "place", "rsvp", "signature"], styles: ["azulejo", "blueprint", "kraft", "tropical", "notebook", "sunburst"],
    match: ["housewarming", "fiesta de inauguración de casa", "new home", "casa nueva", "crémaillère", "chá de casa nova", "open house", "Einweihungsparty", "inaugurazione casa"],
  },
  dinner: {
    group: "home", emoji: "🍷", seal: "icon:flower", blocks: ["heading", "divider", "text", "date", "place", "agenda", "rsvp", "signature"], styles: ["botanical", "ivory", "minimal", "azulejo", "emerald", "gingham"],
    match: ["dinner", "cena", "dîner", "jantar", "Abendessen", "supper club", "Friendsgiving", "brunch", "lunch", "comida"],
  },
  gamenight: {
    group: "home", emoji: "🎲", seal: "icon:dragon", blocks: ["heading", "text", "date", "place", "agenda", "rsvp"], styles: ["comic", "pocket", "ticket", "bauhaus", "terminal", "confetti"],
    match: ["game night", "board games", "noche de juegos", "juegos de mesa", "soirée jeux", "noite de jogos", "serata giochi", "Spieleabend", "poker", "role-playing"],
  },
  barbecue: {
    group: "home", emoji: "🍖", seal: "icon:sun", blocks: ["heading", "text", "date", "place", "rsvp", "signature"], styles: ["gingham", "western", "tropical", "sunburst", "kraft", "comic"],
    match: ["barbecue", "BBQ", "barbacoa", "churrasco", "asado", "grigliata", "Grillen", "Grillparty", "picnic", "pícnic", "pique-nique"],
  },
  christmas: {
    group: "home", emoji: "🎄", seal: "icon:tree", blocks: ["heading", "text", "date", "place", "agenda", "dress", "rsvp", "signature"], styles: ["festive", "emerald", "deco", "midnight", "ivory", "botanical"],
    match: ["Christmas dinner", "cena de Navidad", "Christmas party", "Noël", "ceia de Natal", "cena di Natale", "Weihnachtsfeier", "Secret Santa", "amigo invisible", "Hanukkah"],
  },
  halloween: {
    group: "home", emoji: "🎃", seal: "icon:moon", blocks: ["heading", "image", "text", "date", "place", "dress", "music", "rsvp"], styles: ["spooky", "gothic", "cinema", "midnight", "pocket", "comic"],
    match: ["Halloween", "costume party", "fiesta de disfraces", "soirée déguisée", "festa à fantasia", "festa in maschera", "Kostümparty", "trick or treat"],
  },
  tournament: {
    group: "home", emoji: "🏆", seal: "icon:crown", blocks: ["heading", "text", "date", "place", "agenda", "link", "rsvp"], styles: ["comic", "pocket", "brutal", "ticket", "western", "swiss"],
    match: ["tournament", "torneo", "tournoi", "torneio", "Turnier", "championship", "campeonato", "match", "partido", "pádel", "five-a-side"],
  },
  /* ── family ── */
  birthday: {
    group: "family", emoji: "🎂", seal: "icon:cake", blocks: ["image", "heading", "text", "date", "place", "countdown", "rsvp", "signature"], styles: ["notebook", "bubblegum", "confetti", "comic", "sunburst", "clouds"],
    match: ["birthday", "cumpleaños", "cumple", "anniversaire", "aniversário", "compleanno", "Geburtstag", "surprise party"],
  },
  wedding: {
    group: "family", emoji: "💍", seal: "icon:ring", blocks: ["heading", "divider", "text", "image", "date", "place", "agenda", "dress", "gift", "rsvp", "signature"], styles: ["parchment", "romance", "deco", "calligraphy", "watercolor", "emerald"],
    match: ["wedding", "boda", "mariage", "casamento", "matrimonio", "Hochzeit"],
  },
  savethedate: {
    group: "family", emoji: "📅", seal: "icon:ring", blocks: ["image", "heading", "text", "date", "place", "countdown", "signature", "reply"], styles: ["editorial", "calligraphy", "ticket", "romance", "minimal", "watercolor"],
    match: ["save the date", "reserva la fecha", "resérvate la fecha", "réservez la date", "reserve a data", "salva la data", "haltet euch den Tag frei", "engagement", "pedida de mano", "fiançailles"],
  },
  bachelor: {
    group: "family", emoji: "🥂", seal: "icon:cheers", blocks: ["heading", "text", "date", "place", "agenda", "dress", "rsvp"], styles: ["editorial", "tropical", "chrome", "western", "groovy", "cinema"],
    match: ["bachelor party", "bachelorette", "hen do", "stag do", "despedida de soltero", "despedida de soltera", "EVJF", "EVG", "despedida de solteira", "addio al nubilato", "addio al celibato", "Junggesellenabschied"],
  },
  anniversary: {
    group: "family", emoji: "💞", seal: "icon:heart", blocks: ["image", "heading", "text", "date", "place", "rsvp", "signature"], styles: ["emerald", "deco", "ivory", "romance", "calligraphy", "midnight"],
    match: ["wedding anniversary", "aniversario de boda", "bodas de plata", "bodas de oro", "noces d'or", "bodas de prata", "nozze d'argento", "Hochzeitstag", "Silberhochzeit", "golden wedding"],
  },
  baby: {
    group: "family", emoji: "🍼", seal: "icon:moon", blocks: ["image", "heading", "text", "date", "place", "gift", "rsvp", "signature"], styles: ["bubblegum", "romance", "botanical", "clouds", "watercolor", "confetti"],
    match: ["baby shower", "chá de bebê", "Babyparty", "fiesta del bebé"],
  },
  genderreveal: {
    group: "family", emoji: "🎈", seal: "icon:balloon", blocks: ["heading", "text", "date", "countdown", "place", "dress", "rsvp", "signature"], styles: ["clouds", "bubblegum", "confetti", "watercolor", "comic", "sunburst"],
    match: ["gender reveal", "revelación de género", "revelación de sexo", "fête de révélation", "chá revelação", "boy or girl", "niño o niña"],
  },
  baptism: {
    group: "family", emoji: "👼", seal: "icon:flower", blocks: ["heading", "text", "date", "place", "agenda", "gift", "rsvp", "signature"], styles: ["clouds", "watercolor", "calligraphy", "azulejo", "ivory", "botanical"],
    match: ["baptism", "christening", "bautizo", "baptême", "batizado", "battesimo", "Taufe", "naming ceremony"],
  },
  communion: {
    group: "family", emoji: "🤍", seal: "icon:flower", blocks: ["image", "heading", "text", "date", "place", "agenda", "gift", "rsvp", "signature"], styles: ["calligraphy", "watercolor", "ivory", "azulejo", "clouds", "botanical"],
    match: ["First Communion", "primera comunión", "première communion", "primeira comunhão", "prima comunione", "Erstkommunion", "confirmation", "cresima", "Konfirmation", "bar mitzvah"],
  },
  quinceanera: {
    group: "family", emoji: "👑", seal: "icon:crown", blocks: ["image", "heading", "text", "date", "place", "agenda", "dress", "gift", "rsvp", "signature"], styles: ["editorial", "emerald", "romance", "deco", "chrome", "watercolor"],
    match: ["quinceañera", "mis quince", "XV años", "fiesta de 15", "festa de 15 anos", "debutante", "sweet sixteen", "sweet 16", "diciottesimo", "18 anni"],
  },
  graduation: {
    group: "family", emoji: "🎓", seal: "icon:cap", blocks: ["heading", "image", "text", "countdown", "date", "place", "rsvp"], styles: ["midnight", "parchment", "launch", "emerald", "ticket", "confetti"],
    match: ["graduation", "graduación", "remise de diplôme", "formatura", "laurea", "Abschlussfeier", "Abifeier", "PhD", "tesis"],
  },
  reunion: {
    group: "family", emoji: "🫂", seal: "icon:balloon", blocks: ["image", "heading", "text", "date", "place", "agenda", "rsvp"], styles: ["sunburst", "gingham", "typewriter", "groovy", "kraft", "ticket"],
    match: ["family reunion", "reunión familiar", "class reunion", "antiguos alumnos", "cousinade", "retrouvailles", "reunião de família", "rimpatriata", "Klassentreffen", "Familientreffen"],
  },
  petbirthday: {
    group: "family", emoji: "🐾", seal: "icon:cake", blocks: ["image", "heading", "text", "date", "place", "rsvp", "signature"], styles: ["comic", "gingham", "bubblegum", "confetti", "sunburst", "clouds"],
    match: ["dog birthday", "cumpleaños del perro", "cat birthday", "pet party", "anniversaire du chien", "aniversário do cachorro", "compleanno del cane", "Hundegeburtstag", "puppy party"],
  },
};

/** Letters and notes: words for someone, with no date to come to and nobody to count. */
export const isLetterKind = (k: Kind) => k === "letter" || OCCASION[k].group === "letters";
/** Something people come to, so it asks who's coming. */
export const gathers = (k: Kind) => OCCASION[k].blocks.includes("rsvp");

const fold = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
/** Does this occasion answer to what was typed? `name` is what it's called on screen. */
export const matches = (k: Kind, name: string, typed: string) => {
  const q = fold(typed.trim());
  return !q || [name, k, ...OCCASION[k].match].some((w) => fold(w).includes(q));
};
