/**
 * Letter languages: everything a *guest* reads (template copy, action buttons on the card, the envelope).
 * App UI copy lives in lib/ui.ts.
 */
import { detectLang } from "./lang";
import type { Kind, Lang } from "./model";

type Guest = {
  to: string; open: string; tapToOpen: string;
  /** The sealed envelope: its label on the front (one tap turns it over), and the hint under it on each side. */
  turn: string; hintFront: string; hintBack: string; share: string; copied: string; print: string;
  calendar: string; map: string; attending: string; notAttending: string; maybe: string; deadline: string;
  days: string; hours: string; minutes: string; seconds: string; scan: string; makeYourOwn: string; today: string;
  /** One tap after the letter is open. Stars rate the app, not the host. */
  rate: string; rated: string; stars: (n: number) => string;
  friend: string; // default {name} when there's no guest
  /** The message a guest sends back from an RSVP button: thanks (naming the host when known) + the answer. */
  reply: { thanks: (host?: string) => string; yes: string; maybe: string; no: string };
  /** The note that carries the letter when the host sends it by email or chat. */
  mail: {
    forYou: string;
    hello: (name?: string) => string;
    lead: string;
    brand: string;
    chat: (name?: string) => string;
  };
  mapFrame: string; musicFrame: string; // names of the embedded map and player, for screen readers
  rsvpFlat: string; // printed RSVP line, e.g. "Please confirm"
  /** Answering on the letter: who it is (shared link only), how it went, and messaging the host as an extra. */
  rsvp: {
    ask: string; name: string; needName: string; saving: string; saved: string; change: string;
    failed: string; retry: string; message: (via: string) => string; email: string; demo: string;
  };
};
export type Dict = {
  langName: string;
  kinds: Record<Kind, string>; // fallback title when a letter has no heading
  guest: Guest;
  tpl: Record<Kind, { h: string; t: string; sign: string }>;
};

const es: Dict = {
  langName: "Español",
  kinds: { birthday: "Cumpleaños", wedding: "Boda", party: "Fiesta", baby: "Baby shower", dinner: "Cena", graduation: "Graduación", launch: "Lanzamiento", event: "Evento", letter: "Carta" },
  guest: {
    to: "Para", open: "Abrir", tapToOpen: "Toca el sobre", turn: "Dar la vuelta al sobre", hintFront: "Toca el sobre para darle la vuelta", hintBack: "Toca para abrirlo", share: "Compartir", copied: "¡Copiado!", print: "Descargar",
    calendar: "Añadir al calendario", map: "Cómo llegar", attending: "Allí estaré", notAttending: "No podré", maybe: "Quizás",
    deadline: "Responde antes del", days: "días", hours: "horas", minutes: "min", seconds: "seg", scan: "Escanéame",
    makeYourOwn: "Crea tu sobre mágico", today: "¡Es hoy!",
    rate: "¿Qué te ha parecido?", rated: "Gracias.", stars: (n) => `${n} de 5`,
    friend: "Querido Invitado", mapFrame: "Mapa", musicFrame: "Reproductor de música", rsvpFlat: "Confirma tu asistencia",
    rsvp: { ask: "¿Vienes?", name: "Tu nombre", needName: "Escribe tu nombre para que sepan quién responde.", saving: "Guardando tu respuesta…", saved: "¡Gracias! Tu respuesta ha llegado.", change: "Cambiar respuesta", failed: "Tu respuesta no ha llegado. Comprueba tu conexión e inténtalo otra vez.", retry: "Intentar otra vez", message: (via) => `Escribir también por ${via}`, email: "email", demo: "Es una prueba: no se ha guardado ninguna respuesta." },
    reply: { thanks: (h?: string) => (h ? `¡Gracias por la invitación, ${h}!` : "¡Gracias por la invitación!"), yes: "Allí estaré.", maybe: "Puede que vaya; te lo confirmo pronto.", no: "Por desgracia, no podré ir." },
    mail: {
      forYou: "Una carta para ti",
      hello: (n) => (n ? `Hola ${n},` : "Hola,"),
      lead: "Te dejo una carta. Ábrela en este enlace:",
      brand: "Enviada con Magic Envelope",
      chat: (n) => (n ? `Hola ${n}, te dejo una carta:` : "Te dejo una carta:"),
    },
  },
  tpl: {
    birthday: { h: "¡Cumplo años!", t: "Ven a celebrarlo conmigo. Habrá tarta, música y magia.", sign: "Con cariño" },
    wedding: { h: "Nos casamos", t: "Queremos compartir este día tan especial contigo.", sign: "Con amor" },
    party: { h: "¡Fiesta!", t: "Trae tus mejores pasos de baile.", sign: "¡Te esperamos!" },
    baby: { h: "Baby shower", t: "Un pequeño gran milagro está en camino.", sign: "Con ilusión" },
    dinner: { h: "Cena en casa", t: "Una mesa, buena comida y mejor compañía.", sign: "Hasta pronto" },
    graduation: { h: "¡Me gradúo!", t: "Lo logré. Celebrémoslo juntos.", sign: "Gracias por estar" },
    launch: { h: "Estás en la lista", t: "Algo nuevo está a punto de salir y eres de las primeras personas en verlo.", sign: "Nos vemos dentro" },
    event: { h: "Estás invitado", t: "Nos encantaría contar contigo.", sign: "El equipo" },
    letter: { h: "Querida persona,", t: "Hay cosas que solo caben en una carta…", sign: "Siempre tuyo" },
  },
};

const en: Dict = {
  langName: "English",
  kinds: { birthday: "Birthday", wedding: "Wedding", party: "Party", baby: "Baby shower", dinner: "Dinner", graduation: "Graduation", launch: "Launch", event: "Event", letter: "Letter" },
  guest: {
    to: "To", open: "Open", tapToOpen: "Tap the envelope", turn: "Turn the envelope over", hintFront: "Tap the envelope to turn it over", hintBack: "Tap to open it", share: "Share", copied: "Copied!", print: "Download",
    calendar: "Add to calendar", map: "Directions", attending: "I'll be there", notAttending: "Can't make it", maybe: "Maybe",
    deadline: "Please reply by", days: "days", hours: "hours", minutes: "min", seconds: "sec", scan: "Scan me",
    makeYourOwn: "Make your own magic envelope", today: "It's today!",
    rate: "How was it?", rated: "Thank you.", stars: (n) => `${n} of 5`,
    friend: "Dear Guest", mapFrame: "Map", musicFrame: "Music player", rsvpFlat: "Please RSVP",
    rsvp: { ask: "Are you coming?", name: "Your name", needName: "Write your name so they know who's replying.", saving: "Saving your reply…", saved: "Thank you! Your reply has arrived.", change: "Change reply", failed: "Your reply didn't arrive. Check your connection and try again.", retry: "Try again", message: (via) => `Send a message by ${via} too`, email: "email", demo: "This is a preview: no reply was saved." },
    reply: { thanks: (h?: string) => (h ? `Thanks for inviting me, ${h}!` : "Thanks for the invitation!"), yes: "I'll be there.", maybe: "I might make it — I'll let you know soon.", no: "Sadly, I can't make it." },
    mail: {
      forYou: "A letter for you",
      hello: (n) => (n ? `Hello ${n},` : "Hello,"),
      lead: "I left you a letter. Open it here:",
      brand: "Sent with Magic Envelope",
      chat: (n) => (n ? `Hello ${n}, I left you a letter:` : "I left you a letter:"),
    },
  },
  tpl: {
    birthday: { h: "It's my birthday!", t: "Come celebrate with me. There will be cake, music and magic.", sign: "With love" },
    wedding: { h: "We're getting married", t: "We'd love to share this special day with you.", sign: "With love" },
    party: { h: "Party time!", t: "Bring your best dance moves.", sign: "See you there!" },
    baby: { h: "Baby shower", t: "A tiny miracle is on the way.", sign: "With joy" },
    dinner: { h: "Dinner at ours", t: "One table, good food, better company.", sign: "See you soon" },
    graduation: { h: "I graduated!", t: "I made it. Let's celebrate together.", sign: "Thanks for being there" },
    launch: { h: "You're on the list", t: "Something new is about to come out, and you're one of the first to see it.", sign: "See you inside" },
    event: { h: "You're invited", t: "We'd love to have you with us.", sign: "The team" },
    letter: { h: "Dear you,", t: "Some things only fit in a letter…", sign: "Always yours" },
  },
};

const fr: Dict = {
  langName: "Français",
  kinds: { birthday: "Anniversaire", wedding: "Mariage", party: "Fête", baby: "Baby shower", dinner: "Dîner", graduation: "Diplôme", launch: "Lancement", event: "Événement", letter: "Lettre" },
  guest: {
    to: "Pour", open: "Ouvrir", tapToOpen: "Touchez l'enveloppe", turn: "Retourner l'enveloppe", hintFront: "Touchez l'enveloppe pour la retourner", hintBack: "Touchez pour l'ouvrir", share: "Partager", copied: "Copié !", print: "Télécharger",
    calendar: "Ajouter au calendrier", map: "Itinéraire", attending: "J'y serai", notAttending: "Je ne pourrai pas", maybe: "Peut-être",
    deadline: "Répondez avant le", days: "jours", hours: "heures", minutes: "min", seconds: "s", scan: "Scannez-moi",
    makeYourOwn: "Créez votre enveloppe magique", today: "C'est aujourd'hui !",
    rate: "Qu'en as-tu pensé ?", rated: "Merci.", stars: (n) => `${n} sur 5`,
    friend: "Cher Invité", mapFrame: "Carte", musicFrame: "Lecteur de musique", rsvpFlat: "Merci de confirmer",
    rsvp: { ask: "Tu viens ?", name: "Ton nom", needName: "Écris ton nom pour qu'on sache qui répond.", saving: "Envoi de ta réponse…", saved: "Merci ! Ta réponse est bien arrivée.", change: "Changer de réponse", failed: "Ta réponse n'est pas arrivée. Vérifie ta connexion et réessaie.", retry: "Réessayer", message: (via) => `Écrire aussi par ${via}`, email: "e-mail", demo: "C'est un aperçu : aucune réponse n'a été enregistrée." },
    reply: { thanks: (h?: string) => (h ? `Merci pour l’invitation, ${h} !` : "Merci pour l’invitation !"), yes: "Je serai là.", maybe: "Je viendrai peut-être, je te confirme bientôt.", no: "Malheureusement, je ne pourrai pas venir." },
    mail: {
      forYou: "Une lettre pour toi",
      hello: (n) => (n ? `Bonjour ${n},` : "Bonjour,"),
      lead: "Je te laisse une lettre. Ouvre-la ici :",
      brand: "Envoyée avec Magic Envelope",
      chat: (n) => (n ? `Bonjour ${n}, je te laisse une lettre :` : "Je te laisse une lettre :"),
    },
  },
  tpl: {
    birthday: { h: "C'est mon anniversaire !", t: "Viens fêter ça avec moi. Gâteau, musique et magie.", sign: "Bises" },
    wedding: { h: "Nous nous marions", t: "Nous aimerions partager ce jour unique avec vous.", sign: "Avec amour" },
    party: { h: "C'est la fête !", t: "Apporte tes meilleurs pas de danse.", sign: "À bientôt !" },
    baby: { h: "Baby shower", t: "Un petit miracle arrive.", sign: "Avec joie" },
    dinner: { h: "Dîner à la maison", t: "Une table, de bons plats, une belle compagnie.", sign: "À très vite" },
    graduation: { h: "Diplômé·e !", t: "J'ai réussi. Fêtons-le ensemble.", sign: "Merci d'être là" },
    launch: { h: "Vous êtes sur la liste", t: "Quelque chose de nouveau arrive, et vous faites partie des premiers à le découvrir.", sign: "À très vite" },
    event: { h: "Vous êtes invité·e", t: "Nous serions ravis de vous compter parmi nous.", sign: "L'équipe" },
    letter: { h: "Cher toi,", t: "Certaines choses ne tiennent que dans une lettre…", sign: "Pour toujours" },
  },
};

const pt: Dict = {
  langName: "Português",
  kinds: { birthday: "Aniversário", wedding: "Casamento", party: "Festa", baby: "Chá de bebê", dinner: "Jantar", graduation: "Formatura", launch: "Lançamento", event: "Evento", letter: "Carta" },
  guest: {
    to: "Para", open: "Abrir", tapToOpen: "Toque no envelope", turn: "Virar o envelope", hintFront: "Toque no envelope para virá-lo", hintBack: "Toque para abrir", share: "Compartilhar", copied: "Copiado!", print: "Baixar",
    calendar: "Adicionar à agenda", map: "Como chegar", attending: "Estarei lá", notAttending: "Não poderei", maybe: "Talvez",
    deadline: "Responda até", days: "dias", hours: "horas", minutes: "min", seconds: "seg", scan: "Escaneie",
    makeYourOwn: "Crie seu envelope mágico", today: "É hoje!",
    rate: "O que achou?", rated: "Obrigado.", stars: (n) => `${n} de 5`,
    friend: "Querido Convidado", mapFrame: "Mapa", musicFrame: "Player de música", rsvpFlat: "Confirme presença",
    rsvp: { ask: "Você vem?", name: "Seu nome", needName: "Escreva seu nome para saberem quem está respondendo.", saving: "Salvando sua resposta…", saved: "Obrigado! Sua resposta chegou.", change: "Mudar resposta", failed: "Sua resposta não chegou. Verifique sua conexão e tente de novo.", retry: "Tentar de novo", message: (via) => `Escrever também por ${via}`, email: "e-mail", demo: "Esta é uma prévia: nenhuma resposta foi salva." },
    reply: { thanks: (h?: string) => (h ? `Obrigado pelo convite, ${h}!` : "Obrigado pelo convite!"), yes: "Estarei lá.", maybe: "Talvez eu vá — te confirmo em breve.", no: "Infelizmente, não vou poder ir." },
    mail: {
      forYou: "Uma carta para você",
      hello: (n) => (n ? `Olá ${n},` : "Olá,"),
      lead: "Deixo uma carta para você. Abra neste link:",
      brand: "Enviada com Magic Envelope",
      chat: (n) => (n ? `Olá ${n}, deixo uma carta para você:` : "Deixo uma carta para você:"),
    },
  },
  tpl: {
    birthday: { h: "É meu aniversário!", t: "Vem comemorar comigo. Bolo, música e magia.", sign: "Com carinho" },
    wedding: { h: "Vamos casar", t: "Queremos compartilhar este dia especial com você.", sign: "Com amor" },
    party: { h: "Festa!", t: "Traga seus melhores passos de dança.", sign: "Te esperamos!" },
    baby: { h: "Chá de bebê", t: "Um pequeno milagre está a caminho.", sign: "Com alegria" },
    dinner: { h: "Jantar em casa", t: "Uma mesa, boa comida e ótima companhia.", sign: "Até breve" },
    graduation: { h: "Me formei!", t: "Consegui. Vamos comemorar juntos.", sign: "Obrigado por estar aqui" },
    launch: { h: "Você está na lista", t: "Algo novo está para sair, e você está entre os primeiros a ver.", sign: "Até já" },
    event: { h: "Você está convidado", t: "Adoraríamos contar com você.", sign: "A equipe" },
    letter: { h: "Querida pessoa,", t: "Há coisas que só cabem numa carta…", sign: "Sempre seu" },
  },
};

const it: Dict = {
  langName: "Italiano",
  kinds: { birthday: "Compleanno", wedding: "Matrimonio", party: "Festa", baby: "Baby shower", dinner: "Cena", graduation: "Laurea", launch: "Lancio", event: "Evento", letter: "Lettera" },
  guest: {
    to: "Per", open: "Apri", tapToOpen: "Tocca la busta", turn: "Gira la busta", hintFront: "Tocca la busta per girarla", hintBack: "Tocca per aprirla", share: "Condividi", copied: "Copiato!", print: "Scarica",
    calendar: "Aggiungi al calendario", map: "Indicazioni", attending: "Ci sarò", notAttending: "Non potrò", maybe: "Forse",
    deadline: "Rispondi entro il", days: "giorni", hours: "ore", minutes: "min", seconds: "sec", scan: "Scansionami",
    makeYourOwn: "Crea la tua busta magica", today: "È oggi!",
    rate: "Che te n'è parso?", rated: "Grazie.", stars: (n) => `${n} su 5`,
    friend: "Caro Ospite", mapFrame: "Mappa", musicFrame: "Lettore musicale", rsvpFlat: "Conferma la tua presenza",
    rsvp: { ask: "Vieni?", name: "Il tuo nome", needName: "Scrivi il tuo nome, così sanno chi risponde.", saving: "Invio della risposta…", saved: "Grazie! La tua risposta è arrivata.", change: "Cambia risposta", failed: "La tua risposta non è arrivata. Controlla la connessione e riprova.", retry: "Riprova", message: (via) => `Scrivi anche con ${via}`, email: "email", demo: "È un'anteprima: nessuna risposta è stata salvata." },
    reply: { thanks: (h?: string) => (h ? `Grazie per l’invito, ${h}!` : "Grazie per l’invito!"), yes: "Ci sarò.", maybe: "Forse riesco a venire, ti confermo presto.", no: "Purtroppo non riesco a esserci." },
    mail: {
      forYou: "Una lettera per te",
      hello: (n) => (n ? `Ciao ${n},` : "Ciao,"),
      lead: "Ti lascio una lettera. Aprila qui:",
      brand: "Inviata con Magic Envelope",
      chat: (n) => (n ? `Ciao ${n}, ti lascio una lettera:` : "Ti lascio una lettera:"),
    },
  },
  tpl: {
    birthday: { h: "È il mio compleanno!", t: "Vieni a festeggiare con me. Torta, musica e magia.", sign: "Con affetto" },
    wedding: { h: "Ci sposiamo", t: "Vorremmo condividere questo giorno speciale con te.", sign: "Con amore" },
    party: { h: "Festa!", t: "Porta i tuoi passi di danza migliori.", sign: "Ti aspettiamo!" },
    baby: { h: "Baby shower", t: "Un piccolo miracolo è in arrivo.", sign: "Con gioia" },
    dinner: { h: "Cena a casa", t: "Una tavola, buon cibo e ottima compagnia.", sign: "A presto" },
    graduation: { h: "Mi sono laureato/a!", t: "Ce l'ho fatta. Festeggiamo insieme.", sign: "Grazie di esserci" },
    launch: { h: "Sei nella lista", t: "Sta per uscire qualcosa di nuovo, e sei tra i primi a vederlo.", sign: "A presto" },
    event: { h: "Sei invitato", t: "Ci farebbe piacere averti con noi.", sign: "Il team" },
    letter: { h: "Cara persona,", t: "Certe cose stanno solo in una lettera…", sign: "Per sempre tuo" },
  },
};

const de: Dict = {
  langName: "Deutsch",
  kinds: { birthday: "Geburtstag", wedding: "Hochzeit", party: "Party", baby: "Babyparty", dinner: "Abendessen", graduation: "Abschluss", launch: "Launch", event: "Event", letter: "Brief" },
  guest: {
    to: "An", open: "Öffnen", tapToOpen: "Umschlag antippen", turn: "Umschlag umdrehen", hintFront: "Umschlag antippen zum Umdrehen", hintBack: "Antippen zum Öffnen", share: "Teilen", copied: "Kopiert!", print: "Herunterladen",
    calendar: "Zum Kalender", map: "Route", attending: "Ich komme", notAttending: "Ich kann nicht", maybe: "Vielleicht",
    deadline: "Bitte antworte bis", days: "Tage", hours: "Std", minutes: "Min", seconds: "Sek", scan: "Scan mich",
    makeYourOwn: "Erstelle deinen magischen Umschlag", today: "Heute ist es so weit!",
    rate: "Wie fandest du es?", rated: "Danke.", stars: (n) => `${n} von 5`,
    friend: "Lieber Gast", mapFrame: "Karte", musicFrame: "Musikplayer", rsvpFlat: "Bitte gib Bescheid",
    rsvp: { ask: "Kommst du?", name: "Dein Name", needName: "Schreib deinen Namen, damit klar ist, wer antwortet.", saving: "Antwort wird gespeichert…", saved: "Danke! Deine Antwort ist angekommen.", change: "Antwort ändern", failed: "Deine Antwort ist nicht angekommen. Prüf deine Verbindung und versuch es noch einmal.", retry: "Noch einmal versuchen", message: (via) => `Auch per ${via} schreiben`, email: "E-Mail", demo: "Das ist eine Vorschau: Es wurde keine Antwort gespeichert." },
    reply: { thanks: (h?: string) => (h ? `Danke für die Einladung, ${h}!` : "Danke für die Einladung!"), yes: "Ich bin dabei.", maybe: "Vielleicht schaffe ich es – ich sage dir bald Bescheid.", no: "Leider kann ich nicht kommen." },
    mail: {
      forYou: "Ein Brief für dich",
      hello: (n) => (n ? `Hallo ${n},` : "Hallo,"),
      lead: "Ich lege dir einen Brief hin. Öffne ihn hier:",
      brand: "Gesendet mit Magic Envelope",
      chat: (n) => (n ? `Hallo ${n}, ich lege dir einen Brief hin:` : "Ich lege dir einen Brief hin:"),
    },
  },
  tpl: {
    birthday: { h: "Ich habe Geburtstag!", t: "Feier mit mir. Es gibt Kuchen, Musik und Magie.", sign: "Alles Liebe" },
    wedding: { h: "Wir heiraten", t: "Wir möchten diesen besonderen Tag mit dir teilen.", sign: "In Liebe" },
    party: { h: "Party!", t: "Bring deine besten Tanzschritte mit.", sign: "Bis bald!" },
    baby: { h: "Babyparty", t: "Ein kleines Wunder ist unterwegs.", sign: "Voller Vorfreude" },
    dinner: { h: "Abendessen bei uns", t: "Ein Tisch, gutes Essen, noch bessere Gesellschaft.", sign: "Bis bald" },
    graduation: { h: "Geschafft!", t: "Ich habe meinen Abschluss. Lass uns feiern.", sign: "Danke, dass du da bist" },
    launch: { h: "Du stehst auf der Liste", t: "Gleich erscheint etwas Neues, und du gehörst zu den Ersten, die es sehen.", sign: "Bis gleich" },
    event: { h: "Du bist eingeladen", t: "Wir würden uns freuen, dich dabei zu haben.", sign: "Das Team" },
    letter: { h: "Liebe Person,", t: "Manche Dinge passen nur in einen Brief…", sign: "Für immer deins" },
  },
};

export const DICTS: Record<Lang, Dict> = { es, en, fr, pt, it, de };
export const t = (lang: Lang) => DICTS[lang];

export const FLAGS: Record<Lang, string> = { es: "🇪🇸", en: "🇬🇧", fr: "🇫🇷", pt: "🇧🇷", it: "🇮🇹", de: "🇩🇪" };

/** Default letter language for a new letter: the language this person reads the app in. */
export const guessLang = (): Lang => detectLang();
