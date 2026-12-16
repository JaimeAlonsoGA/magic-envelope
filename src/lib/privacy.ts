/**
 * What the privacy page says, in six languages. Every sentence is something the code does: whoever changes what
 * is stored, for how long or who receives it, changes it here too.
 */
import type { Lang } from "./model";

/**
 * TO COMPLETE before publishing: who answers for this data (a name and a country, or a company) and an address
 * people can write to. While either is missing, the page shows the gap and asks search engines to skip it.
 */
export const RESPONSIBLE: string | null = null;
export const CONTACT: string | null = null;
export const COMPLETE = !!(RESPONSIBLE && CONTACT);
/** The day these words last changed. */
export const UPDATED = "2026-12-16";

/** `account`: only where there are accounts. */
type Section = { h: string; p: string[]; account?: true };
type Page = {
  title: string; intro: string; updated: string;
  sections: Section[];
  who: { h: string; by: string; write: string; rights: string; noName: string; noContact: string };
};

const en: Page = {
  title: "Privacy", updated: "Last changed",
  intro: "What Magic Envelope keeps, where, and how to delete it. No ads, nothing sold, no tracking cookies.",
  sections: [
    { h: "While you write", p: ["Your invitation, your guests and their phones and emails stay in your browser. Pictures are uploaded as you add them. One that ends up in no invitation is deleted about 90 days after your last visit.", "If you ask the AI for text or a picture, what you ask goes to an AI model through Vercel."] },
    { h: "When you create the link", p: ["The invitation, your guests' names and their replies are stored on Vercel, which hosts this site. Phones and emails aren't.", "Anyone with the link can open it. Each guest sees only their own name.", "It stays until you delete the invitation, and its replies and pictures go with it. A picture you replace goes a day later.", "Copies in the network last 10 minutes at most. A chat keeps the preview it already showed, and a picture stays if someone else uses it in an invitation of their own."] },
    { h: "If you reply", p: ["Your name, your answer and your message go to whoever invited you. Only they see them."] },
    { h: "Emails", p: ["To send one, the address goes through our server to Resend, which delivers it and keeps it for 30 days.", "To avoid writing twice or too much, we keep a coded mark of each address that can't be read back: with the invitation until it's deleted, and for good if you ask us to stop. Send counts are kept for about 2 days, and your own confirmed address for 90.", "Every email from a host has a link to stop them and another to report it. If you report one, we keep which invitation it was and your coded mark for 90 days."] },
    { h: "If you save to your email", account: true, p: ["Your invitations, lists of guests with their phones and emails, and replies are stored in your account. Your email and your guest lists are encrypted. We don't sell them or write to your guests unless you send it.", "A cookie keeps you signed in, for 90 days without use at most. If you add a passkey, we keep only its public part. Another cookie, for a year, remembers that your email already got in from this browser, so nobody can use up your codes.", "“Delete everything” erases it all and the links you've sent stop working. If something fails halfway, it goes on by itself. Backups of the database forget it within 7 days. Emails and messages already sent stay with whoever received them."] },
    { h: "Who else is involved", p: ["Vercel counts visits without cookies and without the address of any invitation.", "An invitation can include a Google map, or YouTube, Spotify or SoundCloud. Opening it connects to them, with their own rules. Emoji pictures come from jsDelivr."] },
  ],
  who: { h: "Who is responsible", by: "Responsible:", write: "To ask for, correct or delete your data, write to", rights: "You can also complain to your country's data protection authority.", noName: "To complete: name and country", noContact: "To complete: contact address" },
};

const es: Page = {
  title: "Privacidad", updated: "Último cambio",
  intro: "Qué guarda Magic Envelope, dónde y cómo borrarlo. Sin anuncios, sin vender nada y sin cookies de seguimiento.",
  sections: [
    { h: "Mientras escribes", p: ["Tu invitación, tus invitados y sus teléfonos y emails se quedan en tu navegador. Las fotos se suben cuando las añades. La que no acaba en ninguna invitación se borra unos 90 días después de tu última visita.", "Si pides a la IA un texto o una imagen, lo que pides va a un modelo de IA a través de Vercel."] },
    { h: "Cuando creas el enlace", p: ["La invitación, los nombres de tus invitados y sus respuestas se guardan en Vercel, donde está alojada esta web. Los teléfonos y los emails, no.", "Cualquiera con el enlace puede abrirla. Cada invitado ve solo su nombre.", "Se queda hasta que borras la invitación, y con ella se van sus respuestas y sus fotos. Una foto que cambias por otra se borra un día después.", "Las copias en la red duran 10 minutos como máximo. Un chat conserva la vista previa que ya mostró, y una foto se queda si otra persona la usa en una invitación suya."] },
    { h: "Si respondes", p: ["Tu nombre, tu respuesta y tu mensaje llegan a quien te ha invitado. Nadie más los ve."] },
    { h: "Emails", p: ["Para enviar uno, la dirección pasa por nuestro servidor y por Resend, que lo entrega y la guarda 30 días.", "Para no escribir dos veces ni demasiado, guardamos una marca cifrada de cada dirección que no se puede volver a leer: con la invitación hasta que se borra, y para siempre si nos pides que no te escribamos. La cuenta de envíos se guarda unos 2 días, y la confirmación de tu propia dirección, 90.", "Cada email de un anfitrión lleva un enlace para no recibir más y otro para denunciarlo. Si lo denuncias, guardamos 90 días qué invitación era y tu marca cifrada."] },
    { h: "Si guardas con tu email", account: true, p: ["Tus invitaciones, tus listas de invitados con sus teléfonos y emails, y las respuestas se guardan en tu cuenta. Tu email y tus listas van cifrados. No los vendemos, y nadie escribe a tus invitados si no lo envías tú.", "Una cookie mantiene tu sesión, como mucho 90 días sin usarla. Si añades una llave de acceso, solo guardamos su parte pública. Otra cookie recuerda durante un año que tu email ya entró desde este navegador, para que nadie pueda gastar tus códigos.", "«Borrar todo» lo elimina todo y los enlaces que enviaste dejan de funcionar. Si algo falla a medias, sigue solo. Las copias de seguridad de la base de datos lo olvidan en 7 días como máximo. Los emails y mensajes ya enviados se quedan con quien los recibió."] },
    { h: "Quién más interviene", p: ["Vercel cuenta las visitas sin cookies y sin la dirección de ninguna invitación.", "Una invitación puede llevar un mapa de Google, o YouTube, Spotify o SoundCloud. Al abrirla se conecta con ellos, que tienen sus propias normas. Los dibujos de los emojis vienen de jsDelivr."] },
  ],
  who: { h: "Quién es responsable", by: "Responsable:", write: "Para pedir, corregir o borrar tus datos, escribe a", rights: "También puedes reclamar ante la autoridad de protección de datos de tu país.", noName: "Por completar: nombre y país", noContact: "Por completar: dirección de contacto" },
};

const fr: Page = {
  title: "Confidentialité", updated: "Dernier changement",
  intro: "Ce que Magic Envelope garde, où, et comment l’effacer. Pas de publicité, rien n’est vendu, pas de cookies de suivi.",
  sections: [
    { h: "Pendant que vous écrivez", p: ["Votre invitation, vos invités, leurs téléphones et leurs e-mails restent dans votre navigateur. Les photos sont envoyées quand vous les ajoutez. Celle qui ne finit dans aucune invitation est effacée environ 90 jours après votre dernière visite.", "Si vous demandez un texte ou une image à l’IA, votre demande va à un modèle d’IA en passant par Vercel."] },
    { h: "Quand vous créez le lien", p: ["L’invitation, les noms de vos invités et leurs réponses sont gardés chez Vercel, qui héberge ce site. Les téléphones et les e-mails, non.", "Toute personne qui a le lien peut l’ouvrir. Chaque invité ne voit que son nom.", "Elle reste jusqu’à ce que vous la supprimiez ; ses réponses et ses photos partent avec elle. Une photo que vous remplacez est effacée un jour plus tard.", "Les copies sur le réseau durent 10 minutes au plus. Une discussion garde l’aperçu déjà affiché, et une photo reste si quelqu’un d’autre l’utilise dans sa propre invitation."] },
    { h: "Si vous répondez", p: ["Votre nom, votre réponse et votre message vont à la personne qui vous a invité. Personne d’autre ne les voit."] },
    { h: "E-mails", p: ["Pour en envoyer un, l’adresse passe par notre serveur puis par Resend, qui le distribue et la garde 30 jours.", "Pour ne pas écrire deux fois ni trop souvent, nous gardons une empreinte de chaque adresse, impossible à relire : avec l’invitation jusqu’à sa suppression, et pour toujours si vous demandez à ne plus recevoir d’e-mails. Le nombre d’envois est gardé environ 2 jours, et la confirmation de votre propre adresse, 90.", "Chaque e-mail d’un hôte contient un lien pour ne plus en recevoir et un autre pour le signaler. Si vous le signalez, nous gardons 90 jours l’invitation concernée et votre empreinte."] },
    { h: "Si vous enregistrez avec votre e-mail", account: true, p: ["Vos invitations, vos listes d’invités avec téléphones et e-mails, et les réponses sont gardées dans votre compte. Votre e-mail et vos listes sont chiffrés. Nous ne les vendons pas, et personne n’écrit à vos invités si ce n’est pas vous qui envoyez.", "Un cookie garde votre session ouverte, 90 jours au plus sans l’utiliser. Si vous ajoutez une clé d’accès, nous n’en gardons que la partie publique. Un autre cookie retient pendant un an que votre e-mail est déjà entré depuis ce navigateur, pour que personne n’épuise vos codes.", "« Tout supprimer » efface tout et les liens envoyés ne fonctionnent plus. Si quelque chose échoue en route, cela reprend tout seul. Les sauvegardes de la base de données l’oublient en 7 jours au plus. Les e-mails et messages déjà envoyés restent chez ceux qui les ont reçus."] },
    { h: "Qui d’autre intervient", p: ["Vercel compte les visites sans cookies et sans l’adresse d’aucune invitation.", "Une invitation peut contenir une carte Google, ou YouTube, Spotify ou SoundCloud. L’ouvrir vous connecte à eux, avec leurs propres règles. Les dessins des emojis viennent de jsDelivr."] },
  ],
  who: { h: "Qui est responsable", by: "Responsable :", write: "Pour demander, corriger ou effacer vos données, écrivez à", rights: "Vous pouvez aussi saisir l’autorité de protection des données de votre pays.", noName: "À compléter : nom et pays", noContact: "À compléter : adresse de contact" },
};

const pt: Page = {
  title: "Privacidade", updated: "Última mudança",
  intro: "O que o Magic Envelope guarda, onde, e como apagar. Sem anúncios, sem vender nada e sem cookies de rastreamento.",
  sections: [
    { h: "Enquanto você escreve", p: ["Seu convite, seus convidados e os telefones e e-mails deles ficam no seu navegador. As fotos são enviadas quando você as adiciona. A que não fica em nenhum convite é apagada uns 90 dias depois da sua última visita.", "Se você pede um texto ou uma imagem à IA, o pedido vai para um modelo de IA através da Vercel."] },
    { h: "Quando você cria o link", p: ["O convite, os nomes dos convidados e as respostas ficam guardados na Vercel, que hospeda este site. Os telefones e os e-mails, não.", "Qualquer pessoa com o link pode abrir. Cada convidado vê só o próprio nome.", "Fica até você apagar o convite, e as respostas e as fotos vão junto. Uma foto que você troca é apagada um dia depois.", "As cópias na rede duram no máximo 10 minutos. Um chat guarda a prévia que já mostrou, e uma foto fica se outra pessoa a usar em um convite dela."] },
    { h: "Se você responde", p: ["Seu nome, sua resposta e sua mensagem vão para quem convidou. Ninguém mais vê."] },
    { h: "E-mails", p: ["Para enviar um, o endereço passa pelo nosso servidor e pelo Resend, que faz a entrega e o guarda por 30 dias.", "Para não escrever duas vezes nem demais, guardamos uma marca codificada de cada endereço, que não dá para ler de volta: com o convite até ele ser apagado, e para sempre se você pedir para não receber mais. A contagem de envios fica uns 2 dias, e a confirmação do seu próprio endereço, 90.", "Todo e-mail de um anfitrião tem um link para não receber mais e outro para denunciar. Se você denuncia, guardamos por 90 dias qual era o convite e sua marca codificada."] },
    { h: "Se você salva com seu e-mail", account: true, p: ["Seus convites, suas listas de convidados com telefones e e-mails, e as respostas ficam na sua conta. Seu e-mail e suas listas são criptografados. Não vendemos nada disso, e ninguém escreve aos seus convidados se você não enviar.", "Um cookie mantém você conectado, no máximo 90 dias sem uso. Se você adiciona uma chave de acesso, guardamos só a parte pública. Outro cookie lembra por um ano que seu e-mail já entrou por este navegador, para que ninguém gaste seus códigos.", "“Excluir tudo” elimina tudo e os links que você enviou param de funcionar. Se algo falhar no meio, continua sozinho. Os backups do banco de dados esquecem em no máximo 7 dias. E-mails e mensagens já enviados ficam com quem recebeu."] },
    { h: "Quem mais participa", p: ["A Vercel conta as visitas sem cookies e sem o endereço de nenhum convite.", "Um convite pode ter um mapa do Google, ou YouTube, Spotify ou SoundCloud. Ao abrir, ele se conecta a eles, que têm suas próprias regras. Os desenhos dos emojis vêm do jsDelivr."] },
  ],
  who: { h: "Quem é responsável", by: "Responsável:", write: "Para pedir, corrigir ou apagar seus dados, escreva para", rights: "Você também pode reclamar à autoridade de proteção de dados do seu país.", noName: "A completar: nome e país", noContact: "A completar: endereço de contato" },
};

const it: Page = {
  title: "Privacy", updated: "Ultima modifica",
  intro: "Cosa conserva Magic Envelope, dove, e come cancellarlo. Niente pubblicità, niente in vendita, nessun cookie di tracciamento.",
  sections: [
    { h: "Mentre scrivi", p: ["Il tuo invito, i tuoi ospiti e i loro telefoni ed email restano nel tuo browser. Le foto vengono caricate quando le aggiungi. Quella che non finisce in nessun invito viene cancellata circa 90 giorni dopo la tua ultima visita.", "Se chiedi all’IA un testo o un’immagine, la richiesta va a un modello di IA attraverso Vercel."] },
    { h: "Quando crei il link", p: ["L’invito, i nomi degli ospiti e le loro risposte sono conservati su Vercel, che ospita questo sito. I telefoni e le email, no.", "Chiunque abbia il link può aprirlo. Ogni ospite vede solo il suo nome.", "Resta finché non elimini l’invito, e con lui se ne vanno risposte e foto. Una foto che sostituisci viene cancellata un giorno dopo.", "Le copie in rete durano al massimo 10 minuti. Una chat conserva l’anteprima già mostrata, e una foto resta se qualcun altro la usa in un suo invito."] },
    { h: "Se rispondi", p: ["Il tuo nome, la tua risposta e il tuo messaggio arrivano a chi ti ha invitato. Nessun altro li vede."] },
    { h: "Email", p: ["Per inviarne una, l’indirizzo passa dal nostro server e da Resend, che la consegna e lo conserva per 30 giorni.", "Per non scrivere due volte né troppo, teniamo un’impronta di ogni indirizzo che non si può rileggere: con l’invito finché non viene eliminato, e per sempre se chiedi di non ricevere più email. Il conteggio degli invii resta circa 2 giorni, e la conferma del tuo indirizzo 90.", "Ogni email di un organizzatore ha un link per non riceverne più e un altro per segnalarla. Se la segnali, conserviamo per 90 giorni quale invito era e la tua impronta."] },
    { h: "Se salvi con la tua email", account: true, p: ["I tuoi inviti, gli elenchi degli ospiti con telefoni ed email, e le risposte sono conservati nel tuo account. La tua email e i tuoi elenchi sono cifrati. Non li vendiamo, e nessuno scrive ai tuoi ospiti se non sei tu a inviare.", "Un cookie ti tiene connesso, al massimo 90 giorni senza usarlo. Se aggiungi una passkey, conserviamo solo la sua parte pubblica. Un altro cookie ricorda per un anno che la tua email è già entrata da questo browser, così nessuno può esaurire i tuoi codici.", "«Elimina tutto» cancella ogni cosa e i link che hai inviato smettono di funzionare. Se qualcosa si blocca a metà, riprende da solo. I backup del database lo dimenticano entro 7 giorni. Le email e i messaggi già inviati restano a chi li ha ricevuti."] },
    { h: "Chi altro è coinvolto", p: ["Vercel conta le visite senza cookie e senza l’indirizzo di nessun invito.", "Un invito può contenere una mappa di Google, o YouTube, Spotify o SoundCloud. Aprendolo ci si collega a loro, che hanno regole proprie. I disegni delle emoji arrivano da jsDelivr."] },
  ],
  who: { h: "Chi è responsabile", by: "Responsabile:", write: "Per chiedere, correggere o cancellare i tuoi dati, scrivi a", rights: "Puoi anche rivolgerti all’autorità per la protezione dei dati del tuo Paese.", noName: "Da completare: nome e Paese", noContact: "Da completare: indirizzo di contatto" },
};

const de: Page = {
  title: "Datenschutz", updated: "Zuletzt geändert",
  intro: "Was Magic Envelope speichert, wo, und wie du es löschst. Keine Werbung, kein Verkauf, keine Tracking-Cookies.",
  sections: [
    { h: "Während du schreibst", p: ["Deine Einladung, deine Gäste und ihre Telefonnummern und E-Mails bleiben in deinem Browser. Bilder werden hochgeladen, sobald du sie hinzufügst. Eines, das in keiner Einladung landet, wird etwa 90 Tage nach deinem letzten Besuch gelöscht.", "Wenn du die KI um einen Text oder ein Bild bittest, geht deine Anfrage über Vercel an ein KI-Modell."] },
    { h: "Wenn du den Link erstellst", p: ["Die Einladung, die Namen deiner Gäste und ihre Antworten liegen bei Vercel, wo diese Website läuft. Telefonnummern und E-Mails nicht.", "Wer den Link hat, kann sie öffnen. Jeder Gast sieht nur seinen eigenen Namen.", "Sie bleibt, bis du sie löschst. Antworten und Bilder verschwinden mit ihr. Ein ersetztes Bild verschwindet einen Tag später.", "Kopien im Netzwerk halten höchstens 10 Minuten. Ein Chat behält die Vorschau, die er schon gezeigt hat, und ein Bild bleibt, wenn jemand anderes es in einer eigenen Einladung verwendet."] },
    { h: "Wenn du antwortest", p: ["Dein Name, deine Antwort und deine Nachricht gehen an die Person, die dich eingeladen hat. Sonst sieht sie niemand."] },
    { h: "E-Mails", p: ["Beim Senden geht die Adresse über unseren Server an Resend, das die E-Mail zustellt und die Adresse 30 Tage speichert.", "Damit niemand doppelt oder zu oft Post bekommt, behalten wir von jeder Adresse einen Code, der sich nicht zurücklesen lässt: bei der Einladung, bis sie gelöscht wird, und dauerhaft, wenn du keine E-Mails mehr willst. Zähler für den Versand bleiben etwa 2 Tage, die Bestätigung deiner eigenen Adresse 90.", "In jeder E-Mail eines Gastgebers ist ein Link, um keine mehr zu bekommen, und einer, um sie zu melden. Wenn du sie meldest, behalten wir 90 Tage, welche Einladung es war, und deinen Code."] },
    { h: "Wenn du mit deiner E-Mail speicherst", account: true, p: ["Deine Einladungen, deine Gästelisten mit Telefonnummern und E-Mails und die Antworten liegen in deinem Konto. Deine E-Mail und deine Listen sind verschlüsselt. Wir verkaufen sie nicht, und niemand schreibt deinen Gästen, wenn du es nicht sendest.", "Ein Cookie hält dich angemeldet, höchstens 90 Tage ohne Nutzung. Von einem Passkey speichern wir nur den öffentlichen Teil. Ein weiteres Cookie merkt sich ein Jahr lang, dass deine E-Mail sich in diesem Browser schon angemeldet hat, damit niemand deine Codes aufbrauchen kann.", "„Alles löschen“ entfernt alles, und verschickte Links funktionieren nicht mehr. Bleibt etwas auf halbem Weg stehen, geht es von selbst weiter. Sicherungen der Datenbank vergessen es nach höchstens 7 Tagen. Schon gesendete E-Mails und Nachrichten bleiben bei den Empfängern."] },
    { h: "Wer noch beteiligt ist", p: ["Vercel zählt Besuche ohne Cookies und ohne die Adresse einer Einladung.", "Eine Einladung kann eine Google-Karte, YouTube, Spotify oder SoundCloud enthalten. Beim Öffnen verbindet sie sich mit ihnen, und es gelten deren Regeln. Die Emoji-Bilder kommen von jsDelivr."] },
  ],
  who: { h: "Wer verantwortlich ist", by: "Verantwortlich:", write: "Um deine Daten anzufragen, zu ändern oder zu löschen, schreib an", rights: "Du kannst dich auch bei der Datenschutzbehörde deines Landes beschweren.", noName: "Noch zu ergänzen: Name und Land", noContact: "Noch zu ergänzen: Kontaktadresse" },
};

export const PRIVACY: Record<Lang, Page> = { en, es, fr, pt, it, de };
