/**
 * Localized search copy: the site's title/description and every occasion landing page, written
 * for how people search in each language (slugs are the search terms, not translations of ids).
 */
import type { Kind, Lang } from "./model";
import type { Occasion, SiteCopy } from "./seo";

type Localized = { site: SiteCopy; slugs: Record<Kind, string>; occasions: Record<Kind, Occasion> };

export const LOCALIZED: Record<Exclude<Lang, "en">, Localized> = {
  es: {
    site: {
      title: "Invitaciones online gratis · Magic Envelope",
      description: "Crea invitaciones online gratis para bodas, cumpleaños, fiestas y más. Cada invitado ve su nombre en el sobre y responde con un toque. Sin cuenta ni anuncios.",
    },
    slugs: {
      wedding: "invitaciones-de-boda", birthday: "invitaciones-de-cumpleanos", party: "invitaciones-de-fiesta", baby: "invitaciones-baby-shower",
      dinner: "invitaciones-para-cena", graduation: "invitaciones-de-graduacion", event: "invitaciones-para-eventos", letter: "carta-online", launch: "invitaciones-lanzamiento",
    },
    occasions: {
      wedding: {
        title: "Invitaciones de boda gratis online", h1: "Invitaciones de boda gratis",
        intro: "Envía a cada invitado su propia invitación de boda: su nombre en el sobre, la hora de la ceremonia y del banquete, un mapa, un moodboard de dress code, vuestra lista de regalos y confirmación con un toque.",
        styles: ["parchment", "romance", "deco"],
      },
      birthday: {
        title: "Invitaciones de cumpleaños gratis online", h1: "Invitaciones de cumpleaños gratis",
        intro: "Una invitación de cumpleaños que llega en un sobre con el nombre del invitado, una cuenta atrás hasta la fiesta, el sitio en el mapa y respuestas con un toque.",
        styles: ["notebook", "bubblegum", "confetti"],
      },
      party: {
        title: "Invitaciones de fiesta gratis online", h1: "Invitaciones de fiesta gratis",
        intro: "Una fiesta en casa, una quedada o una noche de fiesta: elige un estilo, añade el sitio, la música y el dress code, y envía a cada uno su propia invitación. Puede ser esta noche.",
        styles: ["groovy", "launch", "midnight"],
      },
      baby: {
        title: "Invitaciones de baby shower gratis online", h1: "Invitaciones de baby shower gratis",
        intro: "Invitaciones de baby shower suaves y cálidas, con la fecha, el lugar, una lista de regalos y las respuestas directas a tu móvil.",
        styles: ["bubblegum", "romance", "botanical"],
      },
      dinner: {
        title: "Invitaciones para cena gratis online", h1: "Invitaciones gratis para cenas",
        intro: "Invita a tu mesa con una carta: el menú o el programa, la dirección y una forma sencilla de decir que sí.",
        styles: ["botanical", "ivory", "minimal"],
      },
      graduation: {
        title: "Invitaciones de graduación gratis online", h1: "Invitaciones de graduación gratis",
        intro: "Celebra el logro: una invitación de graduación con cuenta atrás, el lugar y las respuestas de todos los que quieres que estén.",
        styles: ["midnight", "parchment", "launch"],
      },
      event: {
        title: "Invitaciones para eventos gratis online", h1: "Invitaciones gratis para eventos",
        intro: "Un cinefórum, una actividad, una charla o un encuentro: una invitación limpia con la agenda, el lugar, enlaces y un código QR para el acceso.",
        styles: ["launch", "minimal", "brutal"],
      },
      launch: {
        title: "Invitaciones para lanzamientos, estrenos e inauguraciones", h1: "Invitaciones de lanzamiento",
        intro: "Un lanzamiento, una beta, un single nuevo o la inauguración de una exposición: cada persona recibe su sobre con su nombre, una cuenta atrás hasta el día y el enlace. Se siente como estar en la lista, no en una lista de correo.",
        styles: ["launch", "midnight", "brutal"],
      },
      letter: {
        title: "Escribe una carta online, gratis y lista para enviar", h1: "Escribe una carta online",
        intro: "Hay cosas que solo caben en una carta. Escríbela, elige el papel y envíala: se abre como el correo de verdad y también puedes imprimirla.",
        styles: ["parchment", "typewriter", "ivory"],
      },
    },
  },
  fr: {
    site: {
      title: "Invitations en ligne gratuites · Magic Envelope",
      description: "Créez des invitations en ligne gratuites : mariage, anniversaire, fête… Chaque invité voit son nom sur l’enveloppe et répond en un geste. Sans compte ni publicité.",
    },
    slugs: {
      wedding: "faire-part-mariage", birthday: "invitation-anniversaire", party: "invitation-fete", baby: "invitation-baby-shower",
      dinner: "invitation-diner", graduation: "invitation-remise-diplome", event: "invitation-evenement", letter: "lettre-en-ligne", launch: "invitation-lancement",
    },
    occasions: {
      wedding: {
        title: "Faire-part de mariage gratuit en ligne", h1: "Faire-part de mariage gratuits",
        intro: "Envoyez à chaque invité son propre faire-part : son nom sur l’enveloppe, les horaires de la cérémonie et de la réception, une carte, un moodboard de dress code, votre liste de mariage et une réponse en un geste.",
        styles: ["parchment", "romance", "deco"],
      },
      birthday: {
        title: "Invitation d’anniversaire gratuite en ligne", h1: "Invitations d’anniversaire gratuites",
        intro: "Une invitation d’anniversaire qui arrive dans une enveloppe au nom de l’invité, avec un compte à rebours, le lieu sur la carte et des réponses en un geste.",
        styles: ["notebook", "bubblegum", "confetti"],
      },
      party: {
        title: "Invitation de fête gratuite en ligne", h1: "Invitations de fête gratuites",
        intro: "Une fête à la maison ou une soirée entre amis : choisissez un style, ajoutez le lieu, la musique et le dress code, et envoyez à chacun sa propre invitation. Ce soir, c’est possible.",
        styles: ["groovy", "launch", "midnight"],
      },
      baby: {
        title: "Invitation baby shower gratuite en ligne", h1: "Invitations de baby shower gratuites",
        intro: "Des invitations de baby shower douces et chaleureuses, avec la date, le lieu, une liste de cadeaux et les réponses directement sur votre téléphone.",
        styles: ["bubblegum", "romance", "botanical"],
      },
      dinner: {
        title: "Invitation à dîner gratuite en ligne", h1: "Invitations à dîner gratuites",
        intro: "Invitez à votre table avec une lettre : le menu ou le programme, l’adresse et une façon simple de dire oui.",
        styles: ["botanical", "ivory", "minimal"],
      },
      graduation: {
        title: "Invitation remise de diplôme gratuite", h1: "Invitations de remise de diplôme gratuites",
        intro: "Fêtez l’étape : une invitation avec compte à rebours, le lieu et les réponses de tous ceux que vous voulez voir.",
        styles: ["midnight", "parchment", "launch"],
      },
      event: {
        title: "Invitation d’événement gratuite en ligne", h1: "Invitations d’événement gratuites",
        intro: "Un ciné-club, un atelier, une conférence ou un meetup : une invitation nette avec le programme, le lieu, des liens et un code QR pour l’accueil.",
        styles: ["launch", "minimal", "brutal"],
      },
      launch: {
        title: "Invitations de lancement, de sortie et de vernissage", h1: "Invitations de lancement",
        intro: "Un lancement, une bêta, un nouveau single ou un vernissage : chaque personne reçoit son enveloppe à son nom, un compte à rebours jusqu’au jour J et le lien. On se sent sur la liste, pas dans une newsletter.",
        styles: ["launch", "midnight", "brutal"],
      },
      letter: {
        title: "Écrire une lettre en ligne, gratuite et prête à envoyer", h1: "Écrire une lettre en ligne",
        intro: "Certaines choses ne tiennent que dans une lettre. Écrivez-la, choisissez le papier et envoyez-la : elle s’ouvre comme du vrai courrier, et vous pouvez aussi l’imprimer.",
        styles: ["parchment", "typewriter", "ivory"],
      },
    },
  },
  pt: {
    site: {
      title: "Convites online grátis · Magic Envelope",
      description: "Crie convites online grátis para casamento, aniversário, festa e mais. Cada convidado vê o nome no envelope e responde com um toque. Sem conta nem anúncios.",
    },
    slugs: {
      wedding: "convites-de-casamento", birthday: "convites-de-aniversario", party: "convites-de-festa", baby: "convites-cha-de-bebe",
      dinner: "convites-para-jantar", graduation: "convites-de-formatura", event: "convites-para-eventos", letter: "carta-online", launch: "convites-lancamento",
    },
    occasions: {
      wedding: {
        title: "Convites de casamento grátis online", h1: "Convites de casamento grátis",
        intro: "Envie a cada convidado seu próprio convite de casamento: o nome no envelope, os horários da cerimônia e da festa, um mapa, um moodboard de traje, a lista de presentes e confirmação com um toque.",
        styles: ["parchment", "romance", "deco"],
      },
      birthday: {
        title: "Convites de aniversário grátis online", h1: "Convites de aniversário grátis",
        intro: "Um convite de aniversário que chega num envelope com o nome do convidado, uma contagem regressiva para a festa, o local no mapa e respostas com um toque.",
        styles: ["notebook", "bubblegum", "confetti"],
      },
      party: {
        title: "Convites de festa grátis online", h1: "Convites de festa grátis",
        intro: "Uma festa em casa, um encontro ou uma noitada: escolha um estilo, adicione o local, a música e o traje, e envie a cada um seu próprio convite. Pode ser hoje à noite.",
        styles: ["groovy", "launch", "midnight"],
      },
      baby: {
        title: "Convites de chá de bebê grátis online", h1: "Convites de chá de bebê grátis",
        intro: "Convites de chá de bebê delicados e acolhedores, com a data, o local, a lista de presentes e as respostas direto no seu celular.",
        styles: ["bubblegum", "romance", "botanical"],
      },
      dinner: {
        title: "Convites para jantar grátis online", h1: "Convites grátis para jantar",
        intro: "Convide para a sua mesa com uma carta: o cardápio ou o programa, o endereço e um jeito simples de dizer sim.",
        styles: ["botanical", "ivory", "minimal"],
      },
      graduation: {
        title: "Convites de formatura grátis online", h1: "Convites de formatura grátis",
        intro: "Comemore a conquista: um convite de formatura com contagem regressiva, o local e as respostas de todos que você quer por perto.",
        styles: ["midnight", "parchment", "launch"],
      },
      event: {
        title: "Convites para eventos grátis online", h1: "Convites grátis para eventos",
        intro: "Um cineclube, uma atividade, uma palestra ou um encontro: um convite limpo com a agenda, o local, links e um código QR para o credenciamento.",
        styles: ["launch", "minimal", "brutal"],
      },
      launch: {
        title: "Convites para lançamentos, estreias e vernissages", h1: "Convites de lançamento",
        intro: "Um lançamento, uma beta, um single novo ou a abertura de uma exposição: cada pessoa recebe o seu envelope com o nome dela, uma contagem regressiva até o dia e o link. Parece estar na lista, não numa lista de e-mails.",
        styles: ["launch", "midnight", "brutal"],
      },
      letter: {
        title: "Escreva uma carta online, grátis e pronta para enviar", h1: "Escreva uma carta online",
        intro: "Algumas coisas só cabem numa carta. Escreva, escolha o papel e envie: ela abre como correspondência de verdade, e você também pode imprimir.",
        styles: ["parchment", "typewriter", "ivory"],
      },
    },
  },
  it: {
    site: {
      title: "Inviti online gratis · Magic Envelope",
      description: "Crea inviti online gratis per matrimoni, compleanni, feste e altro. Ogni ospite vede il suo nome sulla busta e risponde con un tocco. Senza account né pubblicità.",
    },
    slugs: {
      wedding: "partecipazioni-matrimonio", birthday: "inviti-compleanno", party: "inviti-festa", baby: "inviti-baby-shower",
      dinner: "inviti-cena", graduation: "inviti-laurea", event: "inviti-eventi", letter: "lettera-online", launch: "inviti-lancio",
    },
    occasions: {
      wedding: {
        title: "Partecipazioni di matrimonio gratis online", h1: "Partecipazioni di matrimonio gratis",
        intro: "Invia a ogni ospite la sua partecipazione: il nome sulla busta, gli orari di cerimonia e ricevimento, una mappa, un moodboard del dress code, la lista nozze e la conferma con un tocco.",
        styles: ["parchment", "romance", "deco"],
      },
      birthday: {
        title: "Inviti di compleanno gratis online", h1: "Inviti di compleanno gratis",
        intro: "Un invito di compleanno che arriva in una busta con il nome dell’ospite, il conto alla rovescia per la festa, il luogo sulla mappa e risposte con un tocco.",
        styles: ["notebook", "bubblegum", "confetti"],
      },
      party: {
        title: "Inviti per feste gratis online", h1: "Inviti gratis per feste",
        intro: "Una festa a casa o una serata tra amici: scegli uno stile, aggiungi il luogo, la musica e il dress code, e invia a ognuno il suo invito. Può essere stasera.",
        styles: ["groovy", "launch", "midnight"],
      },
      baby: {
        title: "Inviti baby shower gratis online", h1: "Inviti gratis per baby shower",
        intro: "Inviti per baby shower delicati e calorosi, con la data, il luogo, una lista regali e le risposte direttamente sul tuo telefono.",
        styles: ["bubblegum", "romance", "botanical"],
      },
      dinner: {
        title: "Inviti a cena gratis online", h1: "Inviti gratis per cene",
        intro: "Invita alla tua tavola con una lettera: il menù o il programma, l’indirizzo e un modo semplice per dire di sì.",
        styles: ["botanical", "ivory", "minimal"],
      },
      graduation: {
        title: "Inviti di laurea gratis online", h1: "Inviti di laurea gratis",
        intro: "Festeggia il traguardo: un invito di laurea con conto alla rovescia, il luogo e le risposte di tutti quelli che vuoi accanto.",
        styles: ["midnight", "parchment", "launch"],
      },
      event: {
        title: "Inviti per eventi gratis online", h1: "Inviti gratis per eventi",
        intro: "Un cineforum, un laboratorio, un incontro o un meetup: un invito pulito con l’agenda, il luogo, i link e un codice QR per l’accoglienza.",
        styles: ["launch", "minimal", "brutal"],
      },
      launch: {
        title: "Inviti per lanci, uscite e inaugurazioni", h1: "Inviti per lanci e inaugurazioni",
        intro: "Un lancio, una beta, un nuovo singolo o l’inaugurazione di una mostra: ognuno riceve la sua busta con il suo nome, il conto alla rovescia e il link. Sembra di essere in lista, non in una mailing list.",
        styles: ["launch", "midnight", "brutal"],
      },
      letter: {
        title: "Scrivi una lettera online, gratis e pronta da inviare", h1: "Scrivi una lettera online",
        intro: "Certe cose stanno solo in una lettera. Scrivila, scegli la carta e inviala: si apre come la posta vera, e puoi anche stamparla.",
        styles: ["parchment", "typewriter", "ivory"],
      },
    },
  },
  de: {
    site: {
      title: "Kostenlose Online-Einladungen · Magic Envelope",
      description: "Gestalte kostenlose Online-Einladungen für Hochzeit, Geburtstag, Party und mehr. Jeder Gast sieht seinen Namen auf dem Umschlag und antwortet mit einem Tipp. Ohne Konto, ohne Werbung.",
    },
    slugs: {
      wedding: "hochzeitseinladungen", birthday: "geburtstagseinladungen", party: "partyeinladungen", baby: "babyparty-einladungen",
      dinner: "einladung-zum-essen", graduation: "einladung-abschlussfeier", event: "event-einladungen", letter: "brief-online", launch: "einladung-launch",
    },
    occasions: {
      wedding: {
        title: "Kostenlose Hochzeitseinladungen online", h1: "Kostenlose Hochzeitseinladungen",
        intro: "Schick jedem Gast seine eigene Hochzeitseinladung: sein Name auf dem Umschlag, die Zeiten von Trauung und Feier, eine Karte, ein Dresscode-Moodboard, eure Wunschliste und Zusage mit einem Tipp.",
        styles: ["parchment", "romance", "deco"],
      },
      birthday: {
        title: "Kostenlose Geburtstagseinladungen online", h1: "Kostenlose Geburtstagseinladungen",
        intro: "Eine Geburtstagseinladung, die im Umschlag mit dem Namen des Gasts ankommt: mit Countdown zur Party, dem Ort auf der Karte und Antworten mit einem Tipp.",
        styles: ["notebook", "bubblegum", "confetti"],
      },
      party: {
        title: "Kostenlose Partyeinladungen online", h1: "Kostenlose Partyeinladungen",
        intro: "Eine Houseparty, ein Treffen oder eine lange Nacht: Wähle einen Stil, füge Ort, Musik und Dresscode hinzu und schick allen ihre eigene Einladung. Auch für heute Abend.",
        styles: ["groovy", "launch", "midnight"],
      },
      baby: {
        title: "Kostenlose Babyparty-Einladungen online", h1: "Kostenlose Einladungen zur Babyparty",
        intro: "Sanfte, herzliche Einladungen zur Babyparty mit Datum, Ort, Wunschliste und Antworten direkt auf dein Handy.",
        styles: ["bubblegum", "romance", "botanical"],
      },
      dinner: {
        title: "Kostenlose Einladungen zum Essen online", h1: "Kostenlose Einladungen zum Essen",
        intro: "Lade mit einem Brief an deinen Tisch ein: Menü oder Ablauf, die Adresse und ein einfacher Weg, Ja zu sagen.",
        styles: ["botanical", "ivory", "minimal"],
      },
      graduation: {
        title: "Kostenlose Einladungen zur Abschlussfeier", h1: "Kostenlose Einladungen zur Abschlussfeier",
        intro: "Feier den Abschluss: eine Einladung mit Countdown, dem Ort und den Antworten von allen, die dabei sein sollen.",
        styles: ["midnight", "parchment", "launch"],
      },
      event: {
        title: "Kostenlose Event-Einladungen online", h1: "Kostenlose Einladungen für Events",
        intro: "Ein Filmclub, ein Workshop, ein Vortrag oder ein Meetup: eine klare Einladung mit Agenda, Ort, Links und QR-Code für den Einlass.",
        styles: ["launch", "minimal", "brutal"],
      },
      launch: {
        title: "Einladungen zu Launch, Release und Vernissage", h1: "Einladungen zum Launch",
        intro: "Ein Produktlaunch, eine Beta, eine neue Single oder eine Vernissage: Jede Person bekommt ihren eigenen Umschlag mit ihrem Namen, einen Countdown bis zum Tag und den Link. Das fühlt sich an wie auf der Liste stehen, nicht wie ein Newsletter.",
        styles: ["launch", "midnight", "brutal"],
      },
      letter: {
        title: "Einen Brief online schreiben, kostenlos und sofort verschickt", h1: "Brief online schreiben",
        intro: "Manches passt nur in einen Brief. Schreib ihn, such das Papier aus und verschick ihn: Er öffnet sich wie echte Post, und du kannst ihn auch drucken.",
        styles: ["parchment", "typewriter", "ivory"],
      },
    },
  },
};
