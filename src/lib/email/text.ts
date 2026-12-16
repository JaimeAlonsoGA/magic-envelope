/** What a guest (or a host confirming their address) reads in our emails, and the chat reminder. In the letter's language. */
import type { Lang } from "../model";

type Text = {
  /** Who and what, above the title. `event`: there is something to come to. */
  invites: (host: string) => string; writes: (host: string) => string; reminds: (host: string) => string;
  subject: { event: (host: string, title: string) => string; letter: (host: string) => string; remind: (title: string) => string };
  hello: (name: string) => string;
  open: string; reply: string;
  when: string; where: string;
  /** Who is really writing, and where an answer goes. */
  why: (host: string) => string; stop: string;
  chatRemind: (name?: string) => string;
  code: { subject: (code: string) => string; title: string; life: string; ignore: string };
  /** The same, for the code that opens an account. */
  enter: { subject: (code: string) => string; title: string; life: string };
  stopPage: { title: string; text: string; go: string; done: string; undo: string; undone: string; stays: string; bad: string; failed: string };
};

export const EMAIL_TEXT: Record<Lang, Text> = {
  en: {
    invites: (h) => `${h} is inviting you`, writes: (h) => `${h} wrote you a letter`, reminds: (h) => `${h} would like to know if you're coming`,
    subject: { event: (h, t) => `${h} is inviting you: ${t}`, letter: (h) => `${h} wrote you a letter`, remind: (t) => `Are you coming? ${t}` },
    hello: (n) => `Hello ${n},`,
    open: "Open the invitation", reply: "Open and reply", when: "When", where: "Where",
    why: (h) => `${h} sent you this with Magic Envelope. If you answer this email, ${h} gets it.`, stop: "Don't email me again",
    chatRemind: (n) => (n ? `Hello ${n}, are you coming? You can answer here:` : "Are you coming? You can answer here:"),
    code: { subject: (c) => `${c} is your code`, title: "Your code", life: "It works for 10 minutes, in the page where you asked for it.", ignore: "If you didn't ask for it, do nothing: nobody can use it without this email." },
    enter: { subject: (c) => `${c} is your code to sign in`, title: "Your code to sign in", life: "It opens everything you've saved. Type it only in Magic Envelope, and give it to nobody. It works for 10 minutes." },
    stopPage: { title: "Stop our emails?", text: "Nobody will be able to write to you through Magic Envelope.", go: "Don't email me again", done: "Done. We won't email you again.", undo: "Undo", undone: "You can receive our emails again.", stays: "This address can't receive our emails.", bad: "This link isn't complete. Open it again from the email.", failed: "It didn't work. Try again." },
  },
  es: {
    invites: (h) => `${h} te invita`, writes: (h) => `${h} te ha escrito una carta`, reminds: (h) => `A ${h} le gustaría saber si vienes`,
    subject: { event: (h, t) => `${h} te invita: ${t}`, letter: (h) => `${h} te ha escrito una carta`, remind: (t) => `¿Vienes? ${t}` },
    hello: (n) => `Hola, ${n}:`,
    open: "Abrir la invitación", reply: "Abrir y responder", when: "Cuándo", where: "Dónde",
    why: (h) => `${h} te ha enviado esto con Magic Envelope. Si respondes a este email, le llega a ${h}.`, stop: "No quiero recibir más emails",
    chatRemind: (n) => (n ? `Hola, ${n}. ¿Vienes? Puedes responder aquí:` : "¿Vienes? Puedes responder aquí:"),
    code: { subject: (c) => `${c} es tu código`, title: "Tu código", life: "Vale durante 10 minutos, en la página donde lo has pedido.", ignore: "Si no lo has pedido, no hagas nada: sin este email nadie puede usarlo." },
    enter: { subject: (c) => `${c} es tu código para entrar`, title: "Tu código para entrar", life: "Abre todo lo que has guardado. Escríbelo solo en Magic Envelope y no se lo des a nadie. Vale durante 10 minutos." },
    stopPage: { title: "¿Dejar de recibir emails?", text: "Nadie podrá escribirte a través de Magic Envelope.", go: "No quiero recibir más emails", done: "Hecho. No volveremos a escribirte.", undo: "Deshacer", undone: "Ya puedes volver a recibir nuestros emails.", stays: "Esta dirección no puede recibir nuestros emails.", bad: "El enlace no está completo. Ábrelo otra vez desde el email.", failed: "No ha funcionado. Inténtalo otra vez." },
  },
  fr: {
    invites: (h) => `${h} vous invite`, writes: (h) => `${h} vous a écrit une lettre`, reminds: (h) => `${h} aimerait savoir si vous venez`,
    subject: { event: (h, t) => `${h} vous invite : ${t}`, letter: (h) => `${h} vous a écrit une lettre`, remind: (t) => `Vous venez ? ${t}` },
    hello: (n) => `Bonjour ${n},`,
    open: "Ouvrir l'invitation", reply: "Ouvrir et répondre", when: "Quand", where: "Où",
    why: (h) => `${h} vous a envoyé ceci avec Magic Envelope. Si vous répondez à cet e-mail, ${h} le recevra.`, stop: "Ne plus recevoir d'e-mails",
    chatRemind: (n) => (n ? `Bonjour ${n}, vous venez ? Vous pouvez répondre ici :` : "Vous venez ? Vous pouvez répondre ici :"),
    code: { subject: (c) => `${c} est votre code`, title: "Votre code", life: "Il est valable 10 minutes, sur la page où vous l'avez demandé.", ignore: "Si vous ne l'avez pas demandé, ne faites rien : personne ne peut l'utiliser sans cet e-mail." },
    enter: { subject: (c) => `${c} est votre code pour entrer`, title: "Votre code pour entrer", life: "Il ouvre tout ce que vous avez enregistré. Saisissez-le uniquement sur Magic Envelope et ne le donnez à personne. Il est valable 10 minutes." },
    stopPage: { title: "Ne plus recevoir nos e-mails ?", text: "Personne ne pourra vous écrire avec Magic Envelope.", go: "Ne plus recevoir d'e-mails", done: "C'est fait. Nous ne vous écrirons plus.", undo: "Annuler", undone: "Vous pouvez de nouveau recevoir nos e-mails.", stays: "Cette adresse ne peut pas recevoir nos e-mails.", bad: "Le lien est incomplet. Ouvrez-le à nouveau depuis l'e-mail.", failed: "Cela n'a pas fonctionné. Réessayez." },
  },
  pt: {
    invites: (h) => `${h} convidou você`, writes: (h) => `${h} escreveu uma carta para você`, reminds: (h) => `${h} gostaria de saber se você vem`,
    subject: { event: (h, t) => `${h} convidou você: ${t}`, letter: (h) => `${h} escreveu uma carta para você`, remind: (t) => `Você vem? ${t}` },
    hello: (n) => `Olá, ${n}!`,
    open: "Abrir o convite", reply: "Abrir e responder", when: "Quando", where: "Onde",
    why: (h) => `${h} enviou isto com o Magic Envelope. Se você responder a este e-mail, ${h} recebe.`, stop: "Não quero mais receber e-mails",
    chatRemind: (n) => (n ? `Olá, ${n}! Você vem? Pode responder aqui:` : "Você vem? Pode responder aqui:"),
    code: { subject: (c) => `${c} é o seu código`, title: "Seu código", life: "Vale por 10 minutos, na página em que você o pediu.", ignore: "Se você não pediu, não faça nada: sem este e-mail ninguém pode usá-lo." },
    enter: { subject: (c) => `${c} é o seu código para entrar`, title: "Seu código para entrar", life: "Ele abre tudo o que você salvou. Digite só no Magic Envelope e não passe para ninguém. Vale por 10 minutos." },
    stopPage: { title: "Parar de receber e-mails?", text: "Ninguém poderá escrever para você pelo Magic Envelope.", go: "Não quero mais receber e-mails", done: "Pronto. Não vamos mais escrever para você.", undo: "Desfazer", undone: "Você pode voltar a receber nossos e-mails.", stays: "Este endereço não pode receber nossos e-mails.", bad: "O link está incompleto. Abra de novo pelo e-mail.", failed: "Não funcionou. Tente de novo." },
  },
  it: {
    invites: (h) => `${h} ti invita`, writes: (h) => `${h} ti ha scritto una lettera`, reminds: (h) => `${h} vorrebbe sapere se vieni`,
    subject: { event: (h, t) => `${h} ti invita: ${t}`, letter: (h) => `${h} ti ha scritto una lettera`, remind: (t) => `Vieni? ${t}` },
    hello: (n) => `Ciao ${n},`,
    open: "Apri l'invito", reply: "Apri e rispondi", when: "Quando", where: "Dove",
    why: (h) => `${h} ti ha inviato questo con Magic Envelope. Se rispondi a questa email, arriva a ${h}.`, stop: "Non voglio più ricevere email",
    chatRemind: (n) => (n ? `Ciao ${n}, vieni? Puoi rispondere qui:` : "Vieni? Puoi rispondere qui:"),
    code: { subject: (c) => `${c} è il tuo codice`, title: "Il tuo codice", life: "Vale 10 minuti, nella pagina in cui l'hai chiesto.", ignore: "Se non l'hai chiesto tu, non fare nulla: senza questa email nessuno può usarlo." },
    enter: { subject: (c) => `${c} è il tuo codice per entrare`, title: "Il tuo codice per entrare", life: "Apre tutto quello che hai salvato. Scrivilo solo su Magic Envelope e non darlo a nessuno. Vale 10 minuti." },
    stopPage: { title: "Non ricevere più email?", text: "Nessuno potrà scriverti tramite Magic Envelope.", go: "Non voglio più ricevere email", done: "Fatto. Non ti scriveremo più.", undo: "Annulla", undone: "Puoi ricevere di nuovo le nostre email.", stays: "Questo indirizzo non può ricevere le nostre email.", bad: "Il link non è completo. Aprilo di nuovo dall'email.", failed: "Non ha funzionato. Riprova." },
  },
  de: {
    invites: (h) => `${h} lädt dich ein`, writes: (h) => `${h} hat dir einen Brief geschrieben`, reminds: (h) => `${h} möchte wissen, ob du kommst`,
    subject: { event: (h, t) => `${h} lädt dich ein: ${t}`, letter: (h) => `${h} hat dir einen Brief geschrieben`, remind: (t) => `Kommst du? ${t}` },
    hello: (n) => `Hallo ${n},`,
    open: "Einladung öffnen", reply: "Öffnen und antworten", when: "Wann", where: "Wo",
    why: (h) => `${h} hat dir das mit Magic Envelope geschickt. Antworten auf diese E-Mail gehen an ${h}.`, stop: "Keine E-Mails mehr",
    chatRemind: (n) => (n ? `Hallo ${n}, kommst du? Hier kannst du antworten:` : "Kommst du? Hier kannst du antworten:"),
    code: { subject: (c) => `${c} ist dein Code`, title: "Dein Code", life: "Er gilt 10 Minuten, auf der Seite, auf der du ihn angefordert hast.", ignore: "Nicht angefordert? Dann musst du nichts tun: Ohne diese E-Mail kann ihn niemand benutzen." },
    enter: { subject: (c) => `${c} ist dein Code zum Anmelden`, title: "Dein Code zum Anmelden", life: "Er öffnet alles, was du gespeichert hast. Gib ihn nur bei Magic Envelope ein und gib ihn niemandem. Er gilt 10 Minuten." },
    stopPage: { title: "Keine E-Mails mehr?", text: "Niemand kann dir dann über Magic Envelope schreiben.", go: "Keine E-Mails mehr", done: "Erledigt. Wir schreiben dir nicht mehr.", undo: "Rückgängig", undone: "Du kannst unsere E-Mails wieder bekommen.", stays: "Diese Adresse kann unsere E-Mails nicht empfangen.", bad: "Der Link ist unvollständig. Öffne ihn noch einmal aus der E-Mail.", failed: "Das hat nicht geklappt. Versuch es noch einmal." },
  },
};
