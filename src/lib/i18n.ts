/**
 * Letter languages: everything a *guest* reads (action buttons on the card, the envelope).
 * App UI copy lives in lib/ui.ts.
 */
import { detectLang } from "./lang";
import type { Kind, Lang } from "./model";

type Guest = {
  to: string; open: string;
  /** The sealed envelope: its label on the front (one tap turns it over), and the hint under it on each side. */
  turn: string; admit: string; share: string; copied: string; print: string;
  calendar: string; map: string; attending: string; notAttending: string; maybe: string; deadline: string;
  days: string; hours: string; minutes: string; seconds: string; scan: string; makeYourOwn: string; report: string; today: string;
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
    failed: string; full: string; retry: string; message: (via: string) => string; email: string; demo: string;
  };
};
export type Dict = {
  langName: string;
  kinds: Record<Kind, string>; // fallback title when a letter has no heading
  guest: Guest;
};

const es: Dict = {
  langName: "Español",
  kinds: {
    birthday: "Cumpleaños", wedding: "Boda", party: "Fiesta", baby: "Baby shower", dinner: "Cena", graduation: "Graduación", launch: "Lanzamiento", event: "Evento", letter: "Carta",
    meetup: "Meetup", hackathon: "Hackatón", demoday: "Demo day", workshop: "Taller", webinar: "Webinar", conference: "Conferencia", offsite: "Jornada de equipo", farewell: "Despedida", retirement: "Jubilación", opening: "Inauguración", exhibition: "Exposición", concert: "Concierto", booklaunch: "Presentación de libro", movienight: "Noche de cine", loveletter: "Carta de amor", thanks: "Carta de agradecimiento", apology: "Carta de disculpa", futureself: "Carta a tu yo del futuro", santa: "Carta a Papá Noel y los Reyes", ask: "¿Quieres ser…?", housewarming: "Fiesta de casa nueva", gamenight: "Noche de juegos", barbecue: "Barbacoa", christmas: "Cena de Navidad", halloween: "Halloween", tournament: "Torneo", savethedate: "Reserva la fecha", bachelor: "Despedida de soltero/a", anniversary: "Aniversario", genderreveal: "Revelación de género", baptism: "Bautizo", communion: "Primera comunión", quinceanera: "Quinceañera", reunion: "Reencuentro", petbirthday: "Cumple de tu mascota",
  },
  guest: {
    to: "Para", open: "Abrir", turn: "Dar la vuelta al sobre", admit: "Entrada", share: "Compartir", copied: "¡Copiado!", print: "Descargar",
    calendar: "Añadir al calendario", map: "Cómo llegar", attending: "Allí estaré", notAttending: "No podré", maybe: "Quizás",
    deadline: "Responde antes del", days: "días", hours: "horas", minutes: "min", seconds: "seg", scan: "Escanéame",
    makeYourOwn: "Crea la tuya", report: "Denunciar", today: "¡Es hoy!",
    rate: "¿Te gusta?", rated: "Gracias.", stars: (n) => `${n} de 5`,
    friend: "Querido Invitado", mapFrame: "Mapa", musicFrame: "Reproductor de música", rsvpFlat: "Confirma tu asistencia",
    rsvp: { ask: "¿Vienes?", name: "Tu nombre", needName: "Escribe tu nombre.", saving: "Enviando…", saved: "¡Gracias! Ha llegado.", change: "Cambiar respuesta", failed: "No ha llegado. Revisa tu conexión.", full: "Este enlace ya no admite más respuestas. Pide el tuyo a quien te invita.", retry: "Intentar otra vez", message: (via) => `Escribir también por ${via}`, email: "email", demo: "Vista previa: no se guarda nada." },
    reply: { thanks: (h?: string) => (h ? `¡Gracias por la invitación, ${h}!` : "¡Gracias por la invitación!"), yes: "Allí estaré.", maybe: "Puede que vaya; te lo confirmo pronto.", no: "Por desgracia, no podré ir." },
    mail: {
      forYou: "Una carta para ti",
      hello: (n) => (n ? `Hola ${n},` : "Hola,"),
      lead: "Te dejo una carta. Ábrela en este enlace:",
      brand: "Enviada con Magic Envelope",
      chat: (n) => (n ? `Hola ${n}, te dejo una carta:` : "Te dejo una carta:"),
    },
  },
};

const en: Dict = {
  langName: "English",
  kinds: {
    birthday: "Birthday", wedding: "Wedding", party: "Party", baby: "Baby shower", dinner: "Dinner", graduation: "Graduation", launch: "Launch", event: "Event", letter: "Letter",
    meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo day", workshop: "Workshop", webinar: "Webinar", conference: "Conference", offsite: "Company offsite", farewell: "Farewell", retirement: "Retirement", opening: "Grand opening", exhibition: "Exhibition", concert: "Concert", booklaunch: "Book launch", movienight: "Movie night", loveletter: "Love letter", thanks: "Thank-you letter", apology: "Apology", futureself: "Letter to your future self", santa: "Letter to Santa", ask: "Will you be…?", housewarming: "Housewarming", gamenight: "Game night", barbecue: "Barbecue", christmas: "Christmas dinner", halloween: "Halloween", tournament: "Tournament", savethedate: "Save the date", bachelor: "Bachelor(ette) party", anniversary: "Anniversary", genderreveal: "Gender reveal", baptism: "Baptism", communion: "First Communion", quinceanera: "Quinceañera", reunion: "Reunion", petbirthday: "Pet birthday",
  },
  guest: {
    to: "To", open: "Open", turn: "Turn the envelope over", admit: "Admit one", share: "Share", copied: "Copied!", print: "Download",
    calendar: "Add to calendar", map: "Directions", attending: "I'll be there", notAttending: "Can't make it", maybe: "Maybe",
    deadline: "Please reply by", days: "days", hours: "hours", minutes: "min", seconds: "sec", scan: "Scan me",
    makeYourOwn: "Make your own", report: "Report", today: "It's today!",
    rate: "Like it?", rated: "Thank you.", stars: (n) => `${n} of 5`,
    friend: "Dear Guest", mapFrame: "Map", musicFrame: "Music player", rsvpFlat: "Please RSVP",
    rsvp: { ask: "Are you coming?", name: "Your name", needName: "Write your name.", saving: "Sending…", saved: "Thank you! It arrived.", change: "Change reply", failed: "It didn't arrive. Check your connection.", full: "This link can't take any more replies. Ask your host for one of your own.", retry: "Try again", message: (via) => `Send a message by ${via} too`, email: "email", demo: "Preview: nothing was saved." },
    reply: { thanks: (h?: string) => (h ? `Thanks for inviting me, ${h}!` : "Thanks for the invitation!"), yes: "I'll be there.", maybe: "I might make it — I'll let you know soon.", no: "Sadly, I can't make it." },
    mail: {
      forYou: "A letter for you",
      hello: (n) => (n ? `Hello ${n},` : "Hello,"),
      lead: "I left you a letter. Open it here:",
      brand: "Sent with Magic Envelope",
      chat: (n) => (n ? `Hello ${n}, I left you a letter:` : "I left you a letter:"),
    },
  },
};

const fr: Dict = {
  langName: "Français",
  kinds: {
    birthday: "Anniversaire", wedding: "Mariage", party: "Fête", baby: "Baby shower", dinner: "Dîner", graduation: "Diplôme", launch: "Lancement", event: "Événement", letter: "Lettre",
    meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo day", workshop: "Atelier", webinar: "Webinaire", conference: "Conférence", offsite: "Séminaire d’équipe", farewell: "Pot de départ", retirement: "Départ à la retraite", opening: "Inauguration", exhibition: "Exposition", concert: "Concert", booklaunch: "Lancement de livre", movienight: "Soirée ciné", loveletter: "Lettre d’amour", thanks: "Lettre de remerciement", apology: "Lettre d’excuses", futureself: "Lettre à mon futur moi", santa: "Lettre au Père Noël", ask: "Veux-tu être… ?", housewarming: "Crémaillère", gamenight: "Soirée jeux", barbecue: "Barbecue", christmas: "Repas de Noël", halloween: "Halloween", tournament: "Tournoi", savethedate: "Save the date", bachelor: "EVJF / EVG", anniversary: "Anniversaire de mariage", genderreveal: "Révélation", baptism: "Baptême", communion: "Première communion", quinceanera: "Quinceañera", reunion: "Retrouvailles", petbirthday: "Anniversaire d’animal",
  },
  guest: {
    to: "Pour", open: "Ouvrir", turn: "Retourner l'enveloppe", admit: "Entrée", share: "Partager", copied: "Copié !", print: "Télécharger",
    calendar: "Ajouter au calendrier", map: "Itinéraire", attending: "J'y serai", notAttending: "Je ne pourrai pas", maybe: "Peut-être",
    deadline: "Répondez avant le", days: "jours", hours: "heures", minutes: "min", seconds: "s", scan: "Scannez-moi",
    makeYourOwn: "Créez la vôtre", report: "Signaler", today: "C'est aujourd'hui !",
    rate: "Ça vous plaît ?", rated: "Merci.", stars: (n) => `${n} sur 5`,
    friend: "Cher Invité", mapFrame: "Carte", musicFrame: "Lecteur de musique", rsvpFlat: "Merci de confirmer",
    rsvp: { ask: "Tu viens ?", name: "Ton nom", needName: "Écrivez votre nom.", saving: "Envoi…", saved: "Merci ! C'est bien arrivé.", change: "Changer de réponse", failed: "Ce n'est pas arrivé. Vérifiez votre connexion.", full: "Ce lien n'accepte plus de réponses. Demandez le vôtre à la personne qui vous invite.", retry: "Réessayer", message: (via) => `Écrire aussi par ${via}`, email: "e-mail", demo: "Aperçu : rien n'est enregistré." },
    reply: { thanks: (h?: string) => (h ? `Merci pour l’invitation, ${h} !` : "Merci pour l’invitation !"), yes: "Je serai là.", maybe: "Je viendrai peut-être, je te confirme bientôt.", no: "Malheureusement, je ne pourrai pas venir." },
    mail: {
      forYou: "Une lettre pour toi",
      hello: (n) => (n ? `Bonjour ${n},` : "Bonjour,"),
      lead: "Je te laisse une lettre. Ouvre-la ici :",
      brand: "Envoyée avec Magic Envelope",
      chat: (n) => (n ? `Bonjour ${n}, je te laisse une lettre :` : "Je te laisse une lettre :"),
    },
  },
};

const pt: Dict = {
  langName: "Português",
  kinds: {
    birthday: "Aniversário", wedding: "Casamento", party: "Festa", baby: "Chá de bebê", dinner: "Jantar", graduation: "Formatura", launch: "Lançamento", event: "Evento", letter: "Carta",
    meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo day", workshop: "Oficina", webinar: "Webinar", conference: "Conferência", offsite: "Encontro da equipe", farewell: "Despedida", retirement: "Aposentadoria", opening: "Inauguração", exhibition: "Exposição", concert: "Show", booklaunch: "Lançamento de livro", movienight: "Noite de cinema", loveletter: "Carta de amor", thanks: "Carta de agradecimento", apology: "Pedido de desculpas", futureself: "Carta para o seu eu do futuro", santa: "Carta para o Papai Noel", ask: "Quer ser…?", housewarming: "Chá de casa nova", gamenight: "Noite de jogos", barbecue: "Churrasco", christmas: "Ceia de Natal", halloween: "Halloween", tournament: "Torneio", savethedate: "Reserve a data", bachelor: "Despedida de solteiro(a)", anniversary: "Bodas", genderreveal: "Chá revelação", baptism: "Batizado", communion: "Primeira comunhão", quinceanera: "Festa de 15 anos", reunion: "Reencontro", petbirthday: "Aniversário do pet",
  },
  guest: {
    to: "Para", open: "Abrir", turn: "Virar o envelope", admit: "Ingresso", share: "Compartilhar", copied: "Copiado!", print: "Baixar",
    calendar: "Adicionar à agenda", map: "Como chegar", attending: "Estarei lá", notAttending: "Não poderei", maybe: "Talvez",
    deadline: "Responda até", days: "dias", hours: "horas", minutes: "min", seconds: "seg", scan: "Escaneie",
    makeYourOwn: "Crie o seu", report: "Denunciar", today: "É hoje!",
    rate: "Gostou?", rated: "Obrigado.", stars: (n) => `${n} de 5`,
    friend: "Querido Convidado", mapFrame: "Mapa", musicFrame: "Player de música", rsvpFlat: "Confirme presença",
    rsvp: { ask: "Você vem?", name: "Seu nome", needName: "Escreva seu nome.", saving: "Enviando…", saved: "Obrigado! Chegou.", change: "Mudar resposta", failed: "Não chegou. Confira sua conexão.", full: "Este link não aceita mais respostas. Peça o seu a quem convidou você.", retry: "Tentar de novo", message: (via) => `Escrever também por ${via}`, email: "e-mail", demo: "Prévia: nada foi salvo." },
    reply: { thanks: (h?: string) => (h ? `Obrigado pelo convite, ${h}!` : "Obrigado pelo convite!"), yes: "Estarei lá.", maybe: "Talvez eu vá — te confirmo em breve.", no: "Infelizmente, não vou poder ir." },
    mail: {
      forYou: "Uma carta para você",
      hello: (n) => (n ? `Olá ${n},` : "Olá,"),
      lead: "Deixo uma carta para você. Abra neste link:",
      brand: "Enviada com Magic Envelope",
      chat: (n) => (n ? `Olá ${n}, deixo uma carta para você:` : "Deixo uma carta para você:"),
    },
  },
};

const it: Dict = {
  langName: "Italiano",
  kinds: {
    birthday: "Compleanno", wedding: "Matrimonio", party: "Festa", baby: "Baby shower", dinner: "Cena", graduation: "Laurea", launch: "Lancio", event: "Evento", letter: "Lettera",
    meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo day", workshop: "Laboratorio", webinar: "Webinar", conference: "Conferenza", offsite: "Giornata aziendale", farewell: "Festa d’addio", retirement: "Pensionamento", opening: "Inaugurazione", exhibition: "Mostra", concert: "Concerto", booklaunch: "Presentazione di un libro", movienight: "Serata cinema", loveletter: "Lettera d’amore", thanks: "Lettera di ringraziamento", apology: "Lettera di scuse", futureself: "Lettera al te del futuro", santa: "Letterina a Babbo Natale", ask: "Vuoi essere…?", housewarming: "Inaugurazione casa", gamenight: "Serata giochi", barbecue: "Grigliata", christmas: "Cena di Natale", halloween: "Halloween", tournament: "Torneo", savethedate: "Save the date", bachelor: "Addio al celibato/nubilato", anniversary: "Anniversario di matrimonio", genderreveal: "Gender reveal", baptism: "Battesimo", communion: "Prima comunione", quinceanera: "Quinceañera", reunion: "Rimpatriata", petbirthday: "Compleanno del pet",
  },
  guest: {
    to: "Per", open: "Apri", turn: "Gira la busta", admit: "Ingresso", share: "Condividi", copied: "Copiato!", print: "Scarica",
    calendar: "Aggiungi al calendario", map: "Indicazioni", attending: "Ci sarò", notAttending: "Non potrò", maybe: "Forse",
    deadline: "Rispondi entro il", days: "giorni", hours: "ore", minutes: "min", seconds: "sec", scan: "Scansionami",
    makeYourOwn: "Crea il tuo", report: "Segnala", today: "È oggi!",
    rate: "Ti piace?", rated: "Grazie.", stars: (n) => `${n} su 5`,
    friend: "Caro Ospite", mapFrame: "Mappa", musicFrame: "Lettore musicale", rsvpFlat: "Conferma la tua presenza",
    rsvp: { ask: "Vieni?", name: "Il tuo nome", needName: "Scrivi il tuo nome.", saving: "Invio…", saved: "Grazie! È arrivata.", change: "Cambia risposta", failed: "Non è arrivata. Controlla la connessione.", full: "Questo link non accetta altre risposte. Chiedi il tuo a chi ti invita.", retry: "Riprova", message: (via) => `Scrivi anche con ${via}`, email: "email", demo: "Anteprima: niente viene salvato." },
    reply: { thanks: (h?: string) => (h ? `Grazie per l’invito, ${h}!` : "Grazie per l’invito!"), yes: "Ci sarò.", maybe: "Forse riesco a venire, ti confermo presto.", no: "Purtroppo non riesco a esserci." },
    mail: {
      forYou: "Una lettera per te",
      hello: (n) => (n ? `Ciao ${n},` : "Ciao,"),
      lead: "Ti lascio una lettera. Aprila qui:",
      brand: "Inviata con Magic Envelope",
      chat: (n) => (n ? `Ciao ${n}, ti lascio una lettera:` : "Ti lascio una lettera:"),
    },
  },
};

const de: Dict = {
  langName: "Deutsch",
  kinds: {
    birthday: "Geburtstag", wedding: "Hochzeit", party: "Party", baby: "Babyparty", dinner: "Abendessen", graduation: "Abschluss", launch: "Launch", event: "Event", letter: "Brief",
    meetup: "Meetup", hackathon: "Hackathon", demoday: "Demo Day", workshop: "Workshop", webinar: "Webinar", conference: "Konferenz", offsite: "Teamausflug", farewell: "Abschied", retirement: "Ruhestand", opening: "Eröffnung", exhibition: "Ausstellung", concert: "Konzert", booklaunch: "Buchpremiere", movienight: "Filmabend", loveletter: "Liebesbrief", thanks: "Dankesbrief", apology: "Entschuldigung", futureself: "Brief an dein zukünftiges Ich", santa: "Brief an den Weihnachtsmann", ask: "Willst du … sein?", housewarming: "Einweihungsparty", gamenight: "Spieleabend", barbecue: "Grillparty", christmas: "Weihnachtsessen", halloween: "Halloween", tournament: "Turnier", savethedate: "Save the Date", bachelor: "Junggesellenabschied", anniversary: "Hochzeitstag", genderreveal: "Gender Reveal", baptism: "Taufe", communion: "Erstkommunion", quinceanera: "Quinceañera", reunion: "Wiedersehen", petbirthday: "Haustier-Geburtstag",
  },
  guest: {
    to: "An", open: "Öffnen", turn: "Umschlag umdrehen", admit: "Eintritt", share: "Teilen", copied: "Kopiert!", print: "Herunterladen",
    calendar: "Zum Kalender", map: "Route", attending: "Ich komme", notAttending: "Ich kann nicht", maybe: "Vielleicht",
    deadline: "Bitte antworte bis", days: "Tage", hours: "Std", minutes: "Min", seconds: "Sek", scan: "Scan mich",
    makeYourOwn: "Eigene erstellen", report: "Melden", today: "Heute ist es so weit!",
    rate: "Gefällt’s dir?", rated: "Danke.", stars: (n) => `${n} von 5`,
    friend: "Lieber Gast", mapFrame: "Karte", musicFrame: "Musikplayer", rsvpFlat: "Bitte gib Bescheid",
    rsvp: { ask: "Kommst du?", name: "Dein Name", needName: "Schreib deinen Namen.", saving: "Wird gesendet…", saved: "Danke! Ist angekommen.", change: "Antwort ändern", failed: "Nicht angekommen. Prüfe deine Verbindung.", full: "Dieser Link nimmt keine Antworten mehr an. Bitte deinen Gastgeber um einen eigenen.", retry: "Noch einmal versuchen", message: (via) => `Auch per ${via} schreiben`, email: "E-Mail", demo: "Vorschau: Nichts wird gespeichert." },
    reply: { thanks: (h?: string) => (h ? `Danke für die Einladung, ${h}!` : "Danke für die Einladung!"), yes: "Ich bin dabei.", maybe: "Vielleicht schaffe ich es – ich sage dir bald Bescheid.", no: "Leider kann ich nicht kommen." },
    mail: {
      forYou: "Ein Brief für dich",
      hello: (n) => (n ? `Hallo ${n},` : "Hallo,"),
      lead: "Hier ist Post für dich. Öffne sie hier:",
      brand: "Gesendet mit Magic Envelope",
      chat: (n) => (n ? `Hallo ${n}, hier ist Post für dich:` : "Hier ist Post für dich:"),
    },
  },
};

export const DICTS: Record<Lang, Dict> = { es, en, fr, pt, it, de };
export const t = (lang: Lang) => DICTS[lang];

export const FLAGS: Record<Lang, string> = { es: "🇪🇸", en: "🇬🇧", fr: "🇫🇷", pt: "🇧🇷", it: "🇮🇹", de: "🇩🇪" };

/** Default letter language for a new letter: the language this person reads the app in. */
export const guessLang = (): Lang => detectLang();
