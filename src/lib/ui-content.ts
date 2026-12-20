/**
 * Copy for what goes inside a letter beyond words: video, surprise, bold and the signature's extras. `edit` is the app's
 * language (the editor), `guest` the letter's (what a guest reads). English is the source; the rest are typed against it.
 */
import type { Lang } from "./model";

const en = {
  edit: {
    bold: "Bold",
    upload: "Upload video", uploading: "Uploading…", removeVideo: "Remove video",
    videoLink: "YouTube or Vimeo link", videoBad: "Paste a YouTube or Vimeo link",
    videoBig: "Up to 4 MB. For a longer one, a YouTube or Vimeo link.", videoFailed: "That video couldn't be read. Try an MP4.",
    autoplay: "Plays by itself, muted",
    icon: "Icon", anyEmoji: "Any emoji", giftIcon: "Gift",
    inside: "Inside", contents: { code: "Code", link: "Link", image: "Photo", video: "Video" },
    code: "Code", codePh: "WELCOME20", message: "Message", messagePh: "20% off your next order",
    hand: "Handwritten", line: "Line under it", printed: "Name below", printedPh: "Ana García, director",
  },
  guest: {
    surprise: "A surprise for you", openIt: "Open your surprise", onLink: "Open it on your link",
    copy: "Copy code", copied: "Copied", go: "Open",
    play: "Play the video", sound: "Turn the sound on", mute: "Turn the sound off", video: "Video",
  },
};
type ContentText = typeof en;

const es: ContentText = {
  edit: {
    bold: "Negrita",
    upload: "Subir vídeo", uploading: "Subiendo…", removeVideo: "Quitar vídeo",
    videoLink: "Enlace de YouTube o Vimeo", videoBad: "Pega un enlace de YouTube o Vimeo",
    videoBig: "Hasta 4 MB. Si es más largo, un enlace de YouTube o Vimeo.", videoFailed: "No se ha podido leer ese vídeo. Prueba con un MP4.",
    autoplay: "Se reproduce solo, sin sonido",
    icon: "Icono", anyEmoji: "Cualquier emoji", giftIcon: "Regalo",
    inside: "Dentro", contents: { code: "Código", link: "Enlace", image: "Foto", video: "Vídeo" },
    code: "Código", codePh: "BIENVENIDA20", message: "Mensaje", messagePh: "20 % en tu próxima compra",
    hand: "A mano", line: "Línea debajo", printed: "Nombre debajo", printedPh: "Ana García, directora",
  },
  guest: {
    surprise: "Una sorpresa para ti", openIt: "Abrir tu sorpresa", onLink: "Ábrela en tu enlace",
    copy: "Copiar código", copied: "Copiado", go: "Abrir",
    play: "Reproducir el vídeo", sound: "Activar el sonido", mute: "Quitar el sonido", video: "Vídeo",
  },
};

const fr: ContentText = {
  edit: {
    bold: "Gras",
    upload: "Ajouter une vidéo", uploading: "Envoi…", removeVideo: "Retirer la vidéo",
    videoLink: "Lien YouTube ou Vimeo", videoBad: "Collez un lien YouTube ou Vimeo",
    videoBig: "4 Mo au plus. Pour une plus longue, un lien YouTube ou Vimeo.", videoFailed: "Impossible de lire cette vidéo. Essayez un MP4.",
    autoplay: "Se lance seule, sans le son",
    icon: "Icône", anyEmoji: "Un autre emoji", giftIcon: "Cadeau",
    inside: "Dedans", contents: { code: "Code", link: "Lien", image: "Photo", video: "Vidéo" },
    code: "Code", codePh: "BIENVENUE20", message: "Message", messagePh: "20 % sur votre prochaine commande",
    hand: "À la main", line: "Trait dessous", printed: "Nom dessous", printedPh: "Anne Martin, directrice",
  },
  guest: {
    surprise: "Une surprise pour vous", openIt: "Ouvrir votre surprise", onLink: "Ouvrez-la sur votre lien",
    copy: "Copier le code", copied: "Copié", go: "Ouvrir",
    play: "Lire la vidéo", sound: "Activer le son", mute: "Couper le son", video: "Vidéo",
  },
};

const pt: ContentText = {
  edit: {
    bold: "Negrito",
    upload: "Enviar vídeo", uploading: "Enviando…", removeVideo: "Tirar vídeo",
    videoLink: "Link do YouTube ou Vimeo", videoBad: "Cole um link do YouTube ou Vimeo",
    videoBig: "Até 4 MB. Se for mais longo, um link do YouTube ou Vimeo.", videoFailed: "Não deu para ler esse vídeo. Tente um MP4.",
    autoplay: "Toca sozinho, sem som",
    icon: "Ícone", anyEmoji: "Qualquer emoji", giftIcon: "Presente",
    inside: "Dentro", contents: { code: "Código", link: "Link", image: "Foto", video: "Vídeo" },
    code: "Código", codePh: "BEMVINDO20", message: "Mensagem", messagePh: "20% na sua próxima compra",
    hand: "À mão", line: "Linha embaixo", printed: "Nome embaixo", printedPh: "Ana Souza, diretora",
  },
  guest: {
    surprise: "Uma surpresa para você", openIt: "Abrir sua surpresa", onLink: "Abra no seu link",
    copy: "Copiar código", copied: "Copiado", go: "Abrir",
    play: "Tocar o vídeo", sound: "Ligar o som", mute: "Tirar o som", video: "Vídeo",
  },
};

const it: ContentText = {
  edit: {
    bold: "Grassetto",
    upload: "Carica video", uploading: "Caricamento…", removeVideo: "Togli video",
    videoLink: "Link di YouTube o Vimeo", videoBad: "Incolla un link di YouTube o Vimeo",
    videoBig: "Fino a 4 MB. Se è più lungo, un link di YouTube o Vimeo.", videoFailed: "Non è stato possibile leggere quel video. Prova con un MP4.",
    autoplay: "Parte da solo, senza audio",
    icon: "Icona", anyEmoji: "Un altro emoji", giftIcon: "Regalo",
    inside: "Dentro", contents: { code: "Codice", link: "Link", image: "Foto", video: "Video" },
    code: "Codice", codePh: "BENVENUTO20", message: "Messaggio", messagePh: "20% sul prossimo acquisto",
    hand: "A mano", line: "Linea sotto", printed: "Nome sotto", printedPh: "Anna Rossi, direttrice",
  },
  guest: {
    surprise: "Una sorpresa per te", openIt: "Apri la tua sorpresa", onLink: "Aprila dal tuo link",
    copy: "Copia codice", copied: "Copiato", go: "Apri",
    play: "Riproduci il video", sound: "Attiva l’audio", mute: "Togli l’audio", video: "Video",
  },
};

const de: ContentText = {
  edit: {
    bold: "Fett",
    upload: "Video hochladen", uploading: "Wird hochgeladen…", removeVideo: "Video entfernen",
    videoLink: "YouTube- oder Vimeo-Link", videoBad: "Füge einen YouTube- oder Vimeo-Link ein",
    videoBig: "Bis 4 MB. Für ein längeres einen YouTube- oder Vimeo-Link.", videoFailed: "Das Video ließ sich nicht lesen. Versuch es mit MP4.",
    autoplay: "Startet von selbst, ohne Ton",
    icon: "Symbol", anyEmoji: "Beliebiges Emoji", giftIcon: "Geschenk",
    inside: "Drin", contents: { code: "Code", link: "Link", image: "Foto", video: "Video" },
    code: "Code", codePh: "WILLKOMMEN20", message: "Nachricht", messagePh: "20 % auf deinen nächsten Einkauf",
    hand: "Handschrift", line: "Linie darunter", printed: "Name darunter", printedPh: "Anna Weber, Direktorin",
  },
  guest: {
    surprise: "Eine Überraschung für dich", openIt: "Überraschung öffnen", onLink: "Öffne sie über deinen Link",
    copy: "Code kopieren", copied: "Kopiert", go: "Öffnen",
    play: "Video abspielen", sound: "Ton einschalten", mute: "Ton ausschalten", video: "Video",
  },
};

export const CONTENT_TEXT: Record<Lang, ContentText> = { en, es, fr, pt, it, de };
