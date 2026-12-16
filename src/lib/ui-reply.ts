/**
 * The words of answering with a letter, and of who opened it. Guests read them in the letter's language, hosts in the
 * app's, so both sides are here.
 */
import type { Lang } from "./model";

const en = {
  reply: "Reply",
  // writing
  to: (n: string) => `To ${n}`, letter: "Your letter", ph: "Write here…", name: "Your name", needText: "Write something first.", needName: "Sign it with your name.",
  paper: "Change the paper", close: "Close the envelope", leave: "Leave it for later",
  only: (n: string) => (n ? `Only ${n} can read it.` : "Only whoever sent you this letter can read it."),
  send: "Send", edit: "Keep writing", sending: "Sending…", demo: "Preview: nothing was sent.",
  error: { failed: "It didn't arrive. Check your connection. Your letter is still here.", rate: "Too many for now. Your letter is still here: try later.", full: "No more letters fit here right now. Yours is still here: try tomorrow.", closed: "They aren't taking letters here now. Yours is still here.", turn: "There is a newer letter. Read it before you send yours.", gone: "The letter you're answering is no longer there." },
  // sent
  sent: "Sent.", sentOnly: (n: string) => (n ? `Only ${n} can open it. If they answer, you'll see it here, in this browser.` : "Only whoever wrote to you can open it. If they answer, you'll see it here, in this browser."),
  done: "Done", keep: "Download", own: "Write a letter of your own", back: "Back to the letter",
  replied: "You've replied.", answered: (n: string) => (n ? `${n} has answered you.` : "You have an answer."), open: "Open it",
  // the owner's side
  letters: "Letters", openFrom: (n: string) => `Open the letter from ${n}`, from: (n: string) => `Letter from ${n}`, isNew: "New", youAnswered: "You answered", answer: "Answer",
  yours: "Your letter", theirs: (n: string) => `From ${n}`, throughLink: (n: string) => `Through ${n}'s link`, throughShared: "Through the link for everyone",
  delete: "Delete", deleteSure: "Tap again: it goes for both of you", stop: "No more letters from this link", stopped: (n: string) => `No more letters or notes through ${n}'s link.`, stoppedShared: "No more letters or notes through the link for everyone.", allow: "Allow them again",
  report: "Report", reported: "Thank you. We'll look at it.", failed: "It didn't work. Try again.", nothing: "This letter is no longer here.", toInvite: "Guests",
  opened: "Opened", wroteBack: "Wrote back", openedShared: (n: number) => (n === 1 ? "Opened once with the link for everyone" : `Opened ${n} times with the link for everyone`),
  block: "Whoever reads it can answer with a letter. Only you see it.",
  signIn: "Sign in with your email to open it.",
  // beside an RSVP
  addNote: "Add a note", note: "Your note", changeNote: "Change the note", saveNote: "Send the note",
};
export type ReplyText = typeof en;

const es: ReplyText = {
  reply: "Responder",
  to: (n) => `Para ${n}`, letter: "Tu carta", ph: "Escribe aquí…", name: "Tu nombre", needText: "Escribe algo primero.", needName: "Fírmala con tu nombre.",
  paper: "Cambiar el papel", close: "Cerrar el sobre", leave: "Dejarlo para luego",
  only: (n) => (n ? `Solo ${n} puede leerla.` : "Solo puede leerla quien te ha escrito."),
  send: "Enviar", edit: "Seguir escribiendo", sending: "Enviando…", demo: "Vista previa: no se ha enviado nada.",
  error: { failed: "No ha llegado. Revisa tu conexión. Tu carta sigue aquí.", rate: "Demasiadas por ahora. Tu carta sigue aquí: prueba más tarde.", full: "Ahora no caben más cartas. La tuya sigue aquí: prueba mañana.", closed: "Ahora no recibe cartas por aquí. La tuya sigue aquí.", turn: "Hay una carta más nueva. Léela antes de enviar la tuya.", gone: "La carta a la que respondes ya no existe." },
  sent: "Enviada.", sentOnly: (n) => (n ? `Solo ${n} puede abrirla. Si te responde, lo verás aquí, en este navegador.` : "Solo puede abrirla quien te escribió. Si te responde, lo verás aquí, en este navegador."),
  done: "Listo", keep: "Descargar", own: "Escribir una carta mía", back: "Volver a la carta",
  replied: "Has respondido.", answered: (n) => (n ? `${n} te ha respondido.` : "Tienes una respuesta."), open: "Abrirla",
  letters: "Cartas", openFrom: (n) => `Abrir la carta de ${n}`, from: (n) => `Carta de ${n}`, isNew: "Nueva", youAnswered: "Has respondido", answer: "Responder",
  yours: "Tu carta", theirs: (n) => `De ${n}`, throughLink: (n) => `Con el enlace de ${n}`, throughShared: "Con el enlace para todos",
  delete: "Borrar", deleteSure: "Toca otra vez: se borra para los dos", stop: "No recibir más cartas de este enlace", stopped: (n) => `Ya no llegan cartas ni notas con el enlace de ${n}.`, stoppedShared: "Ya no llegan cartas ni notas con el enlace para todos.", allow: "Permitirlas otra vez",
  report: "Denunciar", reported: "Gracias. Lo miraremos.", failed: "No ha funcionado. Inténtalo otra vez.", nothing: "Esta carta ya no está.", toInvite: "Invitados",
  opened: "Abierta", wroteBack: "Te ha escrito", openedShared: (n) => (n === 1 ? "Abierta una vez con el enlace para todos" : `Abierta ${n} veces con el enlace para todos`),
  block: "Quien la lea puede responder con una carta. Solo la ves tú.",
  signIn: "Entra con tu email para abrirla.",
  addNote: "Añadir una nota", note: "Tu nota", changeNote: "Cambiar la nota", saveNote: "Enviar la nota",
};

const fr: ReplyText = {
  reply: "Répondre",
  to: (n) => `Pour ${n}`, letter: "Votre lettre", ph: "Écrivez ici…", name: "Votre nom", needText: "Écrivez d'abord quelque chose.", needName: "Signez-la de votre nom.",
  paper: "Changer le papier", close: "Fermer l'enveloppe", leave: "Finir plus tard",
  only: (n) => (n ? `${n} est la seule personne à pouvoir la lire.` : "Seule la personne qui vous a écrit peut la lire."),
  send: "Envoyer", edit: "Continuer à écrire", sending: "Envoi…", demo: "Aperçu : rien n'a été envoyé.",
  error: { failed: "Elle n'est pas arrivée. Vérifiez votre connexion. Votre lettre est toujours là.", rate: "Trop de lettres pour l'instant. La vôtre est toujours là : réessayez plus tard.", full: "Il n'y a plus de place pour l'instant. Votre lettre est toujours là : réessayez demain.", closed: "Les lettres ne sont plus acceptées ici. La vôtre est toujours là.", turn: "Il y a une lettre plus récente. Lisez-la avant d'envoyer la vôtre.", gone: "La lettre à laquelle vous répondez n'existe plus." },
  sent: "Envoyée.", sentOnly: (n) => (n ? `${n} est la seule personne à pouvoir l'ouvrir. Sa réponse s'affichera ici, dans ce navigateur.` : "Seule la personne qui vous a écrit peut l'ouvrir. Sa réponse s'affichera ici, dans ce navigateur."),
  done: "Terminé", keep: "Télécharger", own: "Écrire une lettre à moi", back: "Retour à la lettre",
  replied: "Vous avez répondu.", answered: (n) => (n ? `${n} vous a répondu.` : "Vous avez une réponse."), open: "L'ouvrir",
  letters: "Lettres", openFrom: (n) => `Ouvrir la lettre de ${n}`, from: (n) => `Lettre de ${n}`, isNew: "Nouvelle", youAnswered: "Vous avez répondu", answer: "Répondre",
  yours: "Votre lettre", theirs: (n) => `De ${n}`, throughLink: (n) => `Avec le lien de ${n}`, throughShared: "Avec le lien pour tous",
  delete: "Supprimer", deleteSure: "Touchez encore : elle disparaît pour vous deux", stop: "Ne plus recevoir de lettres de ce lien", stopped: (n) => `Plus de lettres ni de mots avec le lien de ${n}.`, stoppedShared: "Plus de lettres ni de mots avec le lien pour tous.", allow: "Les accepter de nouveau",
  report: "Signaler", reported: "Merci. Nous allons regarder.", failed: "Cela n'a pas fonctionné. Réessayez.", nothing: "Cette lettre n'est plus là.", toInvite: "Invités",
  opened: "Ouverte", wroteBack: "Vous a écrit", openedShared: (n) => (n === 1 ? "Ouverte une fois avec le lien pour tous" : `Ouverte ${n} fois avec le lien pour tous`),
  block: "Qui la lit peut répondre par une lettre. Elle n'est visible que par vous.",
  signIn: "Entrez avec votre e-mail pour l'ouvrir.",
  addNote: "Ajouter un mot", note: "Votre mot", changeNote: "Modifier le mot", saveNote: "Envoyer le mot",
};

const pt: ReplyText = {
  reply: "Responder",
  to: (n) => `Para ${n}`, letter: "Sua carta", ph: "Escreva aqui…", name: "Seu nome", needText: "Escreva algo primeiro.", needName: "Assine com seu nome.",
  paper: "Mudar o papel", close: "Fechar o envelope", leave: "Deixar para depois",
  only: (n) => (n ? `Só ${n} pode ler.` : "Só quem escreveu para você pode ler."),
  send: "Enviar", edit: "Continuar escrevendo", sending: "Enviando…", demo: "Prévia: nada foi enviado.",
  error: { failed: "Não chegou. Confira sua conexão. Sua carta continua aqui.", rate: "Cartas demais por agora. A sua continua aqui: tente mais tarde.", full: "Não cabem mais cartas agora. A sua continua aqui: tente amanhã.", closed: "Cartas não são mais aceitas por aqui. A sua continua aqui.", turn: "Há uma carta mais nova. Leia antes de enviar a sua.", gone: "A carta que você responde não existe mais." },
  sent: "Enviada.", sentOnly: (n) => (n ? `Só ${n} pode abrir. Se responder, você verá aqui, neste navegador.` : "Só quem escreveu para você pode abrir. Se responder, você verá aqui, neste navegador."),
  done: "Pronto", keep: "Baixar", own: "Escrever uma carta minha", back: "Voltar à carta",
  replied: "Você respondeu.", answered: (n) => (n ? `${n} respondeu para você.` : "Você tem uma resposta."), open: "Abrir",
  letters: "Cartas", openFrom: (n) => `Abrir a carta de ${n}`, from: (n) => `Carta de ${n}`, isNew: "Nova", youAnswered: "Você respondeu", answer: "Responder",
  yours: "Sua carta", theirs: (n) => `De ${n}`, throughLink: (n) => `Pelo link de ${n}`, throughShared: "Pelo link para todos",
  delete: "Excluir", deleteSure: "Toque de novo: some para os dois", stop: "Não receber mais cartas deste link", stopped: (n) => `Não chegam mais cartas nem notas pelo link de ${n}.`, stoppedShared: "Não chegam mais cartas nem notas pelo link para todos.", allow: "Permitir de novo",
  report: "Denunciar", reported: "Obrigado. Vamos olhar.", failed: "Não funcionou. Tente de novo.", nothing: "Esta carta não está mais aqui.", toInvite: "Convidados",
  opened: "Aberta", wroteBack: "Escreveu para você", openedShared: (n) => (n === 1 ? "Aberta uma vez pelo link para todos" : `Aberta ${n} vezes pelo link para todos`),
  block: "Quem ler pode responder com uma carta. Só você vê.",
  signIn: "Entre com seu e-mail para abrir.",
  addNote: "Adicionar um recado", note: "Seu recado", changeNote: "Mudar o recado", saveNote: "Enviar o recado",
};

const it: ReplyText = {
  reply: "Rispondi",
  to: (n) => `Per ${n}`, letter: "La tua lettera", ph: "Scrivi qui…", name: "Il tuo nome", needText: "Prima scrivi qualcosa.", needName: "Firmala con il tuo nome.",
  paper: "Cambia la carta", close: "Chiudi la busta", leave: "Lasciala per dopo",
  only: (n) => (n ? `Solo ${n} può leggerla.` : "Può leggerla solo chi ti ha scritto."),
  send: "Invia", edit: "Continua a scrivere", sending: "Invio…", demo: "Anteprima: non è stato inviato niente.",
  error: { failed: "Non è arrivata. Controlla la connessione. La tua lettera è ancora qui.", rate: "Troppe per ora. La tua lettera è ancora qui: riprova più tardi.", full: "Per ora non c'è più posto. La tua lettera è ancora qui: riprova domani.", closed: "Qui non si accettano più lettere. La tua è ancora qui.", turn: "C'è una lettera più recente. Leggila prima di inviare la tua.", gone: "La lettera a cui rispondi non c'è più." },
  sent: "Inviata.", sentOnly: (n) => (n ? `Solo ${n} può aprirla. Se ti risponde, lo vedrai qui, in questo browser.` : "Può aprirla solo chi ti ha scritto. Se ti risponde, lo vedrai qui, in questo browser."),
  done: "Fatto", keep: "Scarica", own: "Scrivi una lettera tua", back: "Torna alla lettera",
  replied: "Hai risposto.", answered: (n) => (n ? `${n} ti ha risposto.` : "Hai una risposta."), open: "Aprila",
  letters: "Lettere", openFrom: (n) => `Apri la lettera di ${n}`, from: (n) => `Lettera di ${n}`, isNew: "Nuova", youAnswered: "Hai risposto", answer: "Rispondi",
  yours: "La tua lettera", theirs: (n) => `Da ${n}`, throughLink: (n) => `Con il link di ${n}`, throughShared: "Con il link per tutti",
  delete: "Elimina", deleteSure: "Tocca ancora: sparisce per entrambi", stop: "Non ricevere altre lettere da questo link", stopped: (n) => `Non arrivano più lettere né biglietti con il link di ${n}.`, stoppedShared: "Non arrivano più lettere né biglietti con il link per tutti.", allow: "Accettale di nuovo",
  report: "Segnala", reported: "Grazie. Daremo un'occhiata.", failed: "Non ha funzionato. Riprova.", nothing: "Questa lettera non c'è più.", toInvite: "Invitati",
  opened: "Aperta", wroteBack: "Ti ha scritto", openedShared: (n) => (n === 1 ? "Aperta una volta con il link per tutti" : `Aperta ${n} volte con il link per tutti`),
  block: "Chi la legge può rispondere con una lettera. La vedi solo tu.",
  signIn: "Entra con la tua email per aprirla.",
  addNote: "Aggiungi un biglietto", note: "Il tuo biglietto", changeNote: "Cambia il biglietto", saveNote: "Invia il biglietto",
};

const de: ReplyText = {
  reply: "Antworten",
  to: (n) => `An ${n}`, letter: "Dein Brief", ph: "Schreib hier…", name: "Dein Name", needText: "Schreib zuerst etwas.", needName: "Unterschreib mit deinem Namen.",
  paper: "Papier ändern", close: "Umschlag schließen", leave: "Später weiterschreiben",
  only: (n) => (n ? `Nur ${n} kann ihn lesen.` : "Nur wer dir geschrieben hat, kann ihn lesen."),
  send: "Abschicken", edit: "Weiterschreiben", sending: "Wird gesendet…", demo: "Vorschau: Es wurde nichts gesendet.",
  error: { failed: "Er ist nicht angekommen. Prüf deine Verbindung. Dein Brief ist noch da.", rate: "Zu viele für den Moment. Dein Brief ist noch da: Versuch es später.", full: "Gerade passen keine Briefe mehr hinein. Deiner ist noch da: Versuch es morgen.", closed: "Hier werden keine Briefe mehr angenommen. Deiner ist noch da.", turn: "Es gibt einen neueren Brief. Lies ihn, bevor du deinen abschickst.", gone: "Den Brief, auf den du antwortest, gibt es nicht mehr." },
  sent: "Abgeschickt.", sentOnly: (n) => (n ? `Nur ${n} kann ihn öffnen. Eine Antwort siehst du hier, in diesem Browser.` : "Nur wer dir geschrieben hat, kann ihn öffnen. Eine Antwort siehst du hier, in diesem Browser."),
  done: "Fertig", keep: "Herunterladen", own: "Einen eigenen Brief schreiben", back: "Zurück zum Brief",
  replied: "Du hast geantwortet.", answered: (n) => (n ? `${n} hat dir geantwortet.` : "Du hast eine Antwort."), open: "Öffnen",
  letters: "Briefe", openFrom: (n) => `Brief von ${n} öffnen`, from: (n) => `Brief von ${n}`, isNew: "Neu", youAnswered: "Du hast geantwortet", answer: "Antworten",
  yours: "Dein Brief", theirs: (n) => `Von ${n}`, throughLink: (n) => `Über den Link von ${n}`, throughShared: "Über den Link für alle",
  delete: "Löschen", deleteSure: "Noch einmal tippen: Er verschwindet für euch beide", stop: "Keine Briefe mehr über diesen Link", stopped: (n) => `Über den Link von ${n} kommen keine Briefe und Notizen mehr.`, stoppedShared: "Über den Link für alle kommen keine Briefe und Notizen mehr.", allow: "Wieder annehmen",
  report: "Melden", reported: "Danke. Wir sehen es uns an.", failed: "Das hat nicht geklappt. Versuch es noch einmal.", nothing: "Diesen Brief gibt es nicht mehr.", toInvite: "Gäste",
  opened: "Geöffnet", wroteBack: "Hat dir geschrieben", openedShared: (n) => (n === 1 ? "Einmal über den Link für alle geöffnet" : `${n}-mal über den Link für alle geöffnet`),
  block: "Wer ihn liest, kann mit einem Brief antworten. Nur du siehst ihn.",
  signIn: "Melde dich mit deiner E-Mail an, um ihn zu öffnen.",
  addNote: "Notiz hinzufügen", note: "Deine Notiz", changeNote: "Notiz ändern", saveNote: "Notiz senden",
};

export const REPLY_TEXT: Record<Lang, ReplyText> = { en, es, fr, pt, it, de };
