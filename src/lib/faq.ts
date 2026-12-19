/**
 * The questions people type into a search box, with answers short enough to read. The questions page shows
 * them all, with matching FAQPage structured data; the home and occasion pages show the ones in `BRIEF`.
 */
import type { Lang } from "./model";

export type Faq = { q: string; a: string };
type Topic = "free" | "names" | "many" | "coming" | "print" | "agent" | "tonight" | "launch";
/** `what`: on an occasion's page, the question its own description answers. */
type Page = { title: string; intro: string; what: string; items: Record<Topic, Faq> };

const en: Page = {
  title: "Questions about free online invitations",
  intro: "Free online invitations: no account, no ads, each guest's name on the envelope, and replies in one place. Short answers to what people ask.",
  what: "What can it include?",
  items: {
    free: { q: "Is it really free?", a: "Yes. You don't need an account, and there are no ads and no watermark, for any number of invitations." },
    names: { q: "Does each guest see their own name?", a: "Yes, on the envelope and, if you like, in the text. Add your guests and each one gets their own link." },
    many: { q: "How do I invite a lot of people?", a: "Paste your guest list. Each guest has a Send button for WhatsApp or email with the message already written, and you can copy every link at once. For a group chat, share the link for everyone." },
    coming: { q: "How do I know who's coming?", a: "Guests answer yes, maybe or no on the invitation itself. You see each reply next to their name." },
    print: { q: "Can I print it?", a: "Yes. Download it as an image, one for each guest if you like, to print or to send in any chat." },
    agent: { q: "Can an AI make it?", a: "Yes. AI agents can create, change and export invitations through the API or the MCP server. The instructions are at /developers." },
    tonight: { q: "Can I use it for a house party tonight?", a: "Yes. Pick a party, add the place and the time, and send it: it takes a couple of minutes. A film club or a workshop works the same way, with a schedule and a QR code." },
    launch: { q: "Does it work for a launch or an opening?", a: "Yes. For a product, a beta, a single or an exhibition, add a countdown, the link and a cover image. Each person sees their name on the envelope." },
  },
};

const es: Page = {
  title: "Preguntas sobre invitaciones online gratis",
  intro: "Invitaciones online gratis: sin cuenta ni anuncios, con el nombre de cada invitado en el sobre y las respuestas en un solo sitio. Respuestas cortas a lo que más se pregunta.",
  what: "¿Qué puede llevar?",
  items: {
    free: { q: "¿De verdad es gratis?", a: "Sí. Sin registro, sin anuncios y sin marca de agua, hagas las invitaciones que hagas." },
    names: { q: "¿Cada invitado ve su nombre?", a: "Sí, en el sobre y, si quieres, también en el texto. Añade a tus invitados y cada uno tendrá su propio enlace." },
    many: { q: "¿Cómo invito a mucha gente?", a: "Pega tu lista de invitados. Cada uno tiene un botón para enviársela por WhatsApp o email con el mensaje ya escrito, y puedes copiar todos los enlaces a la vez. Para un grupo, comparte el enlace para todos." },
    coming: { q: "¿Cómo sé quién viene?", a: "Cada invitado responde sí, quizá o no en la propia invitación. Ves cada respuesta junto a su nombre." },
    print: { q: "¿Puedo imprimirla?", a: "Sí. Descárgala como imagen, una por invitado si quieres, para imprimirla o mandarla por cualquier chat." },
    agent: { q: "¿Puede hacerla una IA?", a: "Sí. Los agentes de IA pueden crear, cambiar y exportar invitaciones con la API o el servidor MCP. Las instrucciones están en /developers." },
    tonight: { q: "¿Sirve para una fiesta en casa esta noche?", a: "Sí. Elige fiesta, pon el sitio y la hora y envíala: son un par de minutos. Para un cinefórum o un taller funciona igual, con programa y código QR." },
    launch: { q: "¿Y para un lanzamiento o una inauguración?", a: "También. Para un producto, una beta, un single o una exposición, añade una cuenta atrás, el enlace y una portada. Cada persona ve su nombre en el sobre." },
  },
};

const fr: Page = {
  title: "Questions sur les invitations en ligne gratuites",
  intro: "Invitations en ligne gratuites : sans compte ni publicité, le nom de chaque invité sur l’enveloppe et les réponses au même endroit. Des réponses courtes aux questions fréquentes.",
  what: "Que peut-on y mettre ?",
  items: {
    free: { q: "C’est vraiment gratuit ?", a: "Oui. Sans inscription, sans publicité et sans filigrane, quel que soit le nombre d’invitations." },
    names: { q: "Chaque invité voit-il son nom ?", a: "Oui, sur l’enveloppe et, si vous voulez, dans le texte. Ajoutez vos invités et chacun reçoit son propre lien." },
    many: { q: "Comment inviter beaucoup de monde ?", a: "Collez votre liste d’invités. Pour chacun, un bouton l’envoie par WhatsApp ou par e-mail avec le message déjà écrit, et vous pouvez copier tous les liens d’un coup. Pour un groupe, partagez le lien pour tous." },
    coming: { q: "Comment savoir qui vient ?", a: "Chaque invité répond oui, peut-être ou non sur l’invitation. Vous voyez sa réponse à côté de son nom." },
    print: { q: "Peut-on l’imprimer ?", a: "Oui. Téléchargez-la en image, une par invité si vous voulez, pour l’imprimer ou l’envoyer dans n’importe quelle messagerie." },
    agent: { q: "Une IA peut-elle la créer ?", a: "Oui. Les agents IA peuvent créer, modifier et exporter des invitations avec l’API ou le serveur MCP. Le mode d’emploi est sur /developers." },
    tonight: { q: "Et pour une fête à la maison, ce soir ?", a: "Oui. Choisissez une fête, ajoutez le lieu et l’heure, envoyez : deux minutes suffisent. Pour un ciné-club ou un atelier, c’est pareil, avec un programme et un QR code." },
    launch: { q: "Et pour un lancement ou un vernissage ?", a: "Aussi. Pour un produit, une bêta, un single ou une exposition, ajoutez un compte à rebours, le lien et un visuel. Chacun voit son nom sur l’enveloppe." },
  },
};

const pt: Page = {
  title: "Perguntas sobre convites online grátis",
  intro: "Convites online grátis: sem conta nem anúncios, com o nome de cada convidado no envelope e as respostas num só lugar. Respostas curtas para o que mais perguntam.",
  what: "O que pode ter?",
  items: {
    free: { q: "É grátis mesmo?", a: "Sim. Sem cadastro, sem anúncios e sem marca d’água, para quantos convites você quiser." },
    names: { q: "Cada convidado vê o próprio nome?", a: "Sim, no envelope e, se quiser, também no texto. Adicione os convidados e cada um recebe o seu link." },
    many: { q: "Como convido muita gente?", a: "Cole a sua lista de convidados. Cada um tem um botão para enviar por WhatsApp ou e-mail com a mensagem pronta, e você pode copiar todos os links de uma vez. Para um grupo, compartilhe o link para todos." },
    coming: { q: "Como sei quem vem?", a: "Cada convidado responde sim, talvez ou não no próprio convite. Você vê a resposta ao lado do nome." },
    print: { q: "Dá para imprimir?", a: "Sim. Baixe como imagem, uma por convidado se quiser, para imprimir ou mandar em qualquer conversa." },
    agent: { q: "Uma IA pode criar?", a: "Sim. Agentes de IA podem criar, mudar e exportar convites pela API ou pelo servidor MCP. As instruções estão em /developers." },
    tonight: { q: "Serve para uma festa em casa hoje à noite?", a: "Sim. Escolha festa, coloque o lugar e a hora e envie: leva uns dois minutos. Para um cineclube ou uma oficina é igual, com programação e código QR." },
    launch: { q: "E para um lançamento ou uma abertura?", a: "Também. Para um produto, um beta, um single ou uma exposição, adicione contagem regressiva, o link e uma capa. Cada pessoa vê o nome no envelope." },
  },
};

const it: Page = {
  title: "Domande sugli inviti online gratis",
  intro: "Inviti online gratis: senza account né pubblicità, con il nome di ogni ospite sulla busta e le risposte in un solo posto. Risposte brevi alle domande più comuni.",
  what: "Cosa può contenere?",
  items: {
    free: { q: "È davvero gratis?", a: "Sì. Senza registrazione, senza pubblicità e senza filigrana, per tutti gli inviti che vuoi." },
    names: { q: "Ogni ospite vede il suo nome?", a: "Sì, sulla busta e, se vuoi, anche nel testo. Aggiungi gli ospiti e ognuno avrà il suo link." },
    many: { q: "Come invito tante persone?", a: "Incolla l’elenco degli ospiti. Per ognuno c’è un pulsante per inviarlo su WhatsApp o via email con il messaggio già scritto, e puoi copiare tutti i link insieme. Per un gruppo, condividi il link per tutti." },
    coming: { q: "Come so chi viene?", a: "Ogni ospite risponde sì, forse o no direttamente sull’invito. Vedi la risposta accanto al nome." },
    print: { q: "Posso stamparlo?", a: "Sì. Scaricalo come immagine, una per ospite se vuoi, da stampare o mandare in qualsiasi chat." },
    agent: { q: "Può crearlo un’IA?", a: "Sì. Gli agenti IA possono creare, modificare ed esportare inviti con l’API o il server MCP. Le istruzioni sono su /developers." },
    tonight: { q: "Va bene per una festa in casa stasera?", a: "Sì. Scegli festa, metti il luogo e l’ora e invialo: bastano due minuti. Per un cineforum o un laboratorio è lo stesso, con programma e codice QR." },
    launch: { q: "E per un lancio o un’inaugurazione?", a: "Anche. Per un prodotto, una beta, un singolo o una mostra, aggiungi un conto alla rovescia, il link e una copertina. Ognuno vede il suo nome sulla busta." },
  },
};

const de: Page = {
  title: "Fragen zu kostenlosen Online-Einladungen",
  intro: "Kostenlose Online-Einladungen: ohne Konto, ohne Werbung, mit dem Namen jedes Gastes auf dem Umschlag und allen Antworten an einem Ort. Kurze Antworten auf häufige Fragen.",
  what: "Was passt alles hinein?",
  items: {
    free: { q: "Ist das wirklich kostenlos?", a: "Ja. Ohne Anmeldung, ohne Werbung und ohne Wasserzeichen, egal wie viele Einladungen du machst." },
    names: { q: "Sieht jeder Gast seinen Namen?", a: "Ja, auf dem Umschlag und, wenn du magst, auch im Text. Füge deine Gäste hinzu und jeder bekommt seinen eigenen Link." },
    many: { q: "Wie lade ich viele Leute ein?", a: "Füge deine Gästeliste ein. Für jeden Gast gibt es einen Knopf zum Senden per WhatsApp oder E-Mail mit der fertigen Nachricht, und du kannst alle Links auf einmal kopieren. Für eine Gruppe teilst du den Link für alle." },
    coming: { q: "Woher weiß ich, wer kommt?", a: "Jeder Gast antwortet direkt auf der Einladung mit Ja, Vielleicht oder Nein. Du siehst die Antwort neben dem Namen." },
    print: { q: "Kann ich sie drucken?", a: "Ja. Lade sie als Bild herunter, auf Wunsch eins pro Gast, zum Drucken oder für jeden Chat." },
    agent: { q: "Kann eine KI sie erstellen?", a: "Ja. KI-Agenten können Einladungen über die API oder den MCP-Server erstellen, ändern und exportieren. Die Anleitung steht unter /developers." },
    tonight: { q: "Geht das für eine Hausparty heute Abend?", a: "Ja. Wähl Party, trag Ort und Uhrzeit ein und verschick sie: Das dauert ein paar Minuten. Für einen Filmclub oder Workshop geht es genauso, mit Programm und QR-Code." },
    launch: { q: "Und für einen Launch oder eine Vernissage?", a: "Auch. Für ein Produkt, eine Beta, eine Single oder eine Ausstellung fügst du einen Countdown, den Link und ein Titelbild hinzu. Jeder sieht seinen Namen auf dem Umschlag." },
  },
};

export const FAQ: Record<Lang, Page> = { en, es, fr, pt, it, de };

export const faqItems = (lang: Lang): Faq[] => Object.values(FAQ[lang].items);

/** What most people want to know before starting. A plain letter has nobody to count. */
export const brief = (lang: Lang, letter = false): Faq[] =>
  (["names", ...(letter ? [] : ["coming"]), "print", "agent"] as Topic[]).map((k) => FAQ[lang].items[k]);

export const faqJsonLd = (lang: Lang, url: string) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: lang,
  url,
  mainEntity: faqItems(lang).map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
});
