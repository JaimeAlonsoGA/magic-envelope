/** What a guest (or a host confirming their address) reads in our emails, and the chat reminder. In the letter's language. */
import type { Lang } from "../model";

type Text = {
  /** Who and what, above the title. `event`: there is something to come to. */
  invites: (host: string) => string; writes: (host: string) => string; reminds: (host: string) => string;
  subject: { event: (host: string) => string; letter: (host: string) => string; remind: (host: string) => string };
  hello: (name: string) => string;
  open: string; reply: string;
  when: string; where: string;
  /** Who is really writing, and where an answer goes. */
  why: (host: string, address: string) => string; stop: string; report: string;
  chatRemind: (name?: string) => string;
  code: { subject: (code: string) => string; title: string; life: string; ignore: string };
  /** The same, for the code that opens an account. */
  enter: { subject: (code: string) => string; title: string; life: string };
  /** To the owner: somebody answered their letter. */
  notice: { title: string; about: (letter: string) => string; open: string };
  /** The same, to a guest: the owner answered what they wrote. */
  answered: { title: string; about: (letter: string) => string; open: string };
  stopPage: { title: string; text: string; go: string; done: string; undo: string; undone: string; bad: string; failed: string };
  reportPage: { title: string; text: string; go: string; done: string };
  /** The same, for the page of a letter. */
  reportLetter: { title: string; text: string };
};

export const EMAIL_TEXT: Record<Lang, Text> = {
  en: {
    invites: (h) => `${h} is inviting you`, writes: (h) => `${h} wrote you a letter`, reminds: (h) => `${h} would like to know if you're coming`,
    subject: { event: (h) => `${h} is inviting you`, letter: (h) => `${h} wrote you a letter`, remind: (h) => `Are you coming? ${h} would like to know` },
    hello: (n) => `Hello ${n},`,
    open: "Open the invitation", reply: "Open and reply", when: "When", where: "Where",
    why: (h, e) => `${h} (${e}) sent you this with Magic Envelope, and gets your answer.`, stop: "Don't email me again", report: "Report it",
    chatRemind: (n) => (n ? `Hello ${n}, are you coming? You can answer here:` : "Are you coming? You can answer here:"),
    code: { subject: (c) => `${c} is your code`, title: "Your code", life: "It works for 10 minutes, in the page where you asked for it.", ignore: "If you didn't ask for it, do nothing: nobody can use it without this email." },
    enter: { subject: (c) => `${c} is your code to sign in`, title: "Your code to sign in", life: "It opens everything you've saved. Type it only in Magic Envelope, and give it to nobody. It works for 10 minutes." },
    notice: { title: "You have a letter", about: (l) => `Someone answered “${l}”.`, open: "Open it" },
    answered: { title: "You have an answer", about: (l) => `Your letter about “${l}” has been answered.`, open: "Open it" },
    stopPage: { title: "Stop our emails?", text: "No host will be able to write to you. Codes to sign in still arrive when you ask for one.", go: "Don't email me again", done: "Done. We won't email you again.", undo: "Undo", undone: "You can receive our emails again.", bad: "This link isn't complete. Open it again from the email.", failed: "It didn't work. Try again." },
    reportPage: { title: "Report this email?", text: "We'll look at it. Whoever sent it won't know it was you.", go: "Report it", done: "Thank you. We'll look at it." },
    reportLetter: { title: "Report this letter?", text: "We'll look at it. Whoever made it won't know it was you." },
  },
  es: {
    invites: (h) => `${h} te invita`, writes: (h) => `${h} te ha escrito una carta`, reminds: (h) => `A ${h} le gustaría saber si vienes`,
    subject: { event: (h) => `${h} te invita`, letter: (h) => `${h} te ha escrito una carta`, remind: (h) => `¿Vienes? A ${h} le gustaría saberlo` },
    hello: (n) => `Hola, ${n}:`,
    open: "Abrir la invitación", reply: "Abrir y responder", when: "Cuándo", where: "Dónde",
    why: (h, e) => `${h} (${e}) te ha enviado esto con Magic Envelope y recibe tu respuesta.`, stop: "No quiero recibir más emails", report: "Denunciar",
    chatRemind: (n) => (n ? `Hola, ${n}. ¿Vienes? Puedes responder aquí:` : "¿Vienes? Puedes responder aquí:"),
    code: { subject: (c) => `${c} es tu código`, title: "Tu código", life: "Vale durante 10 minutos, en la página donde lo has pedido.", ignore: "Si no lo has pedido, no hagas nada: sin este email nadie puede usarlo." },
    enter: { subject: (c) => `${c} es tu código para entrar`, title: "Tu código para entrar", life: "Abre todo lo que has guardado. Escríbelo solo en Magic Envelope y no se lo des a nadie. Vale durante 10 minutos." },
    notice: { title: "Tienes una carta", about: (l) => `Han respondido a «${l}».`, open: "Abrirla" },
    answered: { title: "Te han contestado", about: (l) => `Han contestado a tu carta sobre «${l}».`, open: "Abrirla" },
    stopPage: { title: "¿Dejar de recibir emails?", text: "Nadie podrá invitarte por email. Los códigos para entrar sí llegan, cuando los pides.", go: "No quiero recibir más emails", done: "Hecho. No volveremos a escribirte.", undo: "Deshacer", undone: "Ya puedes volver a recibir nuestros emails.", bad: "El enlace no está completo. Ábrelo otra vez desde el email.", failed: "No ha funcionado. Inténtalo otra vez." },
    reportPage: { title: "¿Denunciar este email?", text: "Lo miraremos. Quien lo envió no sabrá que has sido tú.", go: "Denunciar", done: "Gracias. Lo miraremos." },
    reportLetter: { title: "¿Denunciar esta carta?", text: "La miraremos. Quien la hizo no sabrá que has sido tú." },
  },
  fr: {
    invites: (h) => `${h} vous invite`, writes: (h) => `${h} vous a écrit une lettre`, reminds: (h) => `${h} aimerait savoir si vous venez`,
    subject: { event: (h) => `${h} vous invite`, letter: (h) => `${h} vous a écrit une lettre`, remind: (h) => `Vous venez ? ${h} aimerait le savoir` },
    hello: (n) => `Bonjour ${n},`,
    open: "Ouvrir l'invitation", reply: "Ouvrir et répondre", when: "Quand", where: "Où",
    why: (h, e) => `${h} (${e}) vous a envoyé ceci avec Magic Envelope et reçoit votre réponse.`, stop: "Ne plus recevoir d'e-mails", report: "Signaler",
    chatRemind: (n) => (n ? `Bonjour ${n}, vous venez ? Vous pouvez répondre ici :` : "Vous venez ? Vous pouvez répondre ici :"),
    code: { subject: (c) => `${c} est votre code`, title: "Votre code", life: "Il est valable 10 minutes, sur la page où vous l'avez demandé.", ignore: "Si vous ne l'avez pas demandé, ne faites rien : personne ne peut l'utiliser sans cet e-mail." },
    enter: { subject: (c) => `${c} est votre code pour entrer`, title: "Votre code pour entrer", life: "Il ouvre tout ce que vous avez enregistré. Saisissez-le uniquement sur Magic Envelope et ne le donnez à personne. Il est valable 10 minutes." },
    notice: { title: "Vous avez une lettre", about: (l) => `Quelqu’un a répondu à « ${l} ».`, open: "L’ouvrir" },
    answered: { title: "Vous avez une réponse", about: (l) => `On a répondu à votre lettre sur « ${l} ».`, open: "L’ouvrir" },
    stopPage: { title: "Ne plus recevoir nos e-mails ?", text: "Personne ne pourra vous inviter par e-mail. Les codes pour entrer arrivent toujours, quand vous en demandez.", go: "Ne plus recevoir d'e-mails", done: "C'est fait. Nous ne vous écrirons plus.", undo: "Annuler", undone: "Vous pouvez de nouveau recevoir nos e-mails.", bad: "Le lien est incomplet. Ouvrez-le à nouveau depuis l'e-mail.", failed: "Cela n'a pas fonctionné. Réessayez." },
    reportPage: { title: "Signaler cet e-mail ?", text: "Nous allons regarder. La personne qui l'a envoyé ne saura pas que c'est vous.", go: "Signaler", done: "Merci. Nous allons regarder." },
    reportLetter: { title: "Signaler cette lettre ?", text: "Nous allons regarder. La personne qui l'a faite ne saura pas que c'est vous." },
  },
  pt: {
    invites: (h) => `${h} convidou você`, writes: (h) => `${h} escreveu uma carta para você`, reminds: (h) => `${h} gostaria de saber se você vem`,
    subject: { event: (h) => `${h} convidou você`, letter: (h) => `${h} escreveu uma carta para você`, remind: (h) => `Você vem? ${h} gostaria de saber` },
    hello: (n) => `Olá, ${n}!`,
    open: "Abrir o convite", reply: "Abrir e responder", when: "Quando", where: "Onde",
    why: (h, e) => `${h} (${e}) enviou isto com o Magic Envelope e recebe a sua resposta.`, stop: "Não quero mais receber e-mails", report: "Denunciar",
    chatRemind: (n) => (n ? `Olá, ${n}! Você vem? Pode responder aqui:` : "Você vem? Pode responder aqui:"),
    code: { subject: (c) => `${c} é o seu código`, title: "Seu código", life: "Vale por 10 minutos, na página em que você o pediu.", ignore: "Se você não pediu, não faça nada: sem este e-mail ninguém pode usá-lo." },
    enter: { subject: (c) => `${c} é o seu código para entrar`, title: "Seu código para entrar", life: "Ele abre tudo o que você salvou. Digite só no Magic Envelope e não passe para ninguém. Vale por 10 minutos." },
    notice: { title: "Você tem uma carta", about: (l) => `Alguém respondeu a “${l}”.`, open: "Abrir" },
    answered: { title: "Você tem uma resposta", about: (l) => `Responderam à sua carta sobre “${l}”.`, open: "Abrir" },
    stopPage: { title: "Parar de receber e-mails?", text: "Ninguém poderá convidar você por e-mail. Os códigos para entrar ainda chegam, quando você pede.", go: "Não quero mais receber e-mails", done: "Pronto. Não vamos mais escrever para você.", undo: "Desfazer", undone: "Você pode voltar a receber nossos e-mails.", bad: "O link está incompleto. Abra de novo pelo e-mail.", failed: "Não funcionou. Tente de novo." },
    reportPage: { title: "Denunciar este e-mail?", text: "Vamos olhar. Quem enviou não vai saber que foi você.", go: "Denunciar", done: "Obrigado. Vamos olhar." },
    reportLetter: { title: "Denunciar esta carta?", text: "Vamos olhar. Quem fez não vai saber que foi você." },
  },
  it: {
    invites: (h) => `${h} ti invita`, writes: (h) => `${h} ti ha scritto una lettera`, reminds: (h) => `${h} vorrebbe sapere se vieni`,
    subject: { event: (h) => `${h} ti invita`, letter: (h) => `${h} ti ha scritto una lettera`, remind: (h) => `Vieni? ${h} vorrebbe saperlo` },
    hello: (n) => `Ciao ${n},`,
    open: "Apri l'invito", reply: "Apri e rispondi", when: "Quando", where: "Dove",
    why: (h, e) => `${h} (${e}) ti ha inviato questo con Magic Envelope e riceve la tua risposta.`, stop: "Non voglio più ricevere email", report: "Segnala",
    chatRemind: (n) => (n ? `Ciao ${n}, vieni? Puoi rispondere qui:` : "Vieni? Puoi rispondere qui:"),
    code: { subject: (c) => `${c} è il tuo codice`, title: "Il tuo codice", life: "Vale 10 minuti, nella pagina in cui l'hai chiesto.", ignore: "Se non l'hai chiesto tu, non fare nulla: senza questa email nessuno può usarlo." },
    enter: { subject: (c) => `${c} è il tuo codice per entrare`, title: "Il tuo codice per entrare", life: "Apre tutto quello che hai salvato. Scrivilo solo su Magic Envelope e non darlo a nessuno. Vale 10 minuti." },
    notice: { title: "Hai una lettera", about: (l) => `Qualcuno ha risposto a «${l}».`, open: "Aprila" },
    answered: { title: "Hai una risposta", about: (l) => `Hanno risposto alla tua lettera su «${l}».`, open: "Aprila" },
    stopPage: { title: "Non ricevere più email?", text: "Nessuno potrà invitarti per email. I codici per entrare arrivano ancora, quando li chiedi.", go: "Non voglio più ricevere email", done: "Fatto. Non ti scriveremo più.", undo: "Annulla", undone: "Puoi ricevere di nuovo le nostre email.", bad: "Il link non è completo. Aprilo di nuovo dall'email.", failed: "Non ha funzionato. Riprova." },
    reportPage: { title: "Segnalare questa email?", text: "La guarderemo. Chi l'ha inviata non saprà da chi arriva la segnalazione.", go: "Segnala", done: "Grazie. La guarderemo." },
    reportLetter: { title: "Segnalare questa lettera?", text: "La guarderemo. Chi l'ha fatta non saprà da chi arriva la segnalazione." },
  },
  de: {
    invites: (h) => `${h} lädt dich ein`, writes: (h) => `${h} hat dir einen Brief geschrieben`, reminds: (h) => `${h} möchte wissen, ob du kommst`,
    subject: { event: (h) => `${h} lädt dich ein`, letter: (h) => `${h} hat dir einen Brief geschrieben`, remind: (h) => `Kommst du? ${h} möchte es wissen` },
    hello: (n) => `Hallo ${n},`,
    open: "Einladung öffnen", reply: "Öffnen und antworten", when: "Wann", where: "Wo",
    why: (h, e) => `${h} (${e}) hat dir das mit Magic Envelope geschickt und bekommt deine Antwort.`, stop: "Keine E-Mails mehr", report: "Melden",
    chatRemind: (n) => (n ? `Hallo ${n}, kommst du? Hier kannst du antworten:` : "Kommst du? Hier kannst du antworten:"),
    code: { subject: (c) => `${c} ist dein Code`, title: "Dein Code", life: "Er gilt 10 Minuten, auf der Seite, auf der du ihn angefordert hast.", ignore: "Nicht angefordert? Dann musst du nichts tun: Ohne diese E-Mail kann ihn niemand benutzen." },
    enter: { subject: (c) => `${c} ist dein Code zum Anmelden`, title: "Dein Code zum Anmelden", life: "Er öffnet alles, was du gespeichert hast. Gib ihn nur bei Magic Envelope ein und gib ihn niemandem. Er gilt 10 Minuten." },
    notice: { title: "Du hast einen Brief", about: (l) => `Jemand hat auf „${l}“ geantwortet.`, open: "Öffnen" },
    answered: { title: "Du hast eine Antwort", about: (l) => `Auf deinen Brief zu „${l}“ wurde geantwortet.`, open: "Öffnen" },
    stopPage: { title: "Keine E-Mails mehr?", text: "Niemand kann dich dann per E-Mail einladen. Codes zum Anmelden kommen weiterhin, wenn du sie anforderst.", go: "Keine E-Mails mehr", done: "Erledigt. Wir schreiben dir nicht mehr.", undo: "Rückgängig", undone: "Du kannst unsere E-Mails wieder bekommen.", bad: "Der Link ist unvollständig. Öffne ihn noch einmal aus der E-Mail.", failed: "Das hat nicht geklappt. Versuch es noch einmal." },
    reportPage: { title: "Diese E-Mail melden?", text: "Wir sehen sie uns an. Wer sie geschickt hat, erfährt nicht, dass du es warst.", go: "Melden", done: "Danke. Wir sehen sie uns an." },
    reportLetter: { title: "Diesen Brief melden?", text: "Wir sehen ihn uns an. Wer ihn gemacht hat, erfährt nicht, dass du es warst." },
  },
};
