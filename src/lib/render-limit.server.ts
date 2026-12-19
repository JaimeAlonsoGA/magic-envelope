import "server-only";
import { after } from "next/server";
import { untilTomorrow, type Spent } from "./budget.server";
import type { Lang } from "./model";
import { MAX_DRAWN, NotDrawn } from "./render.server";

const TODAY: Record<Lang, string> = {
  en: "We've drawn all the images we can for today. Try again tomorrow.",
  es: "Hoy ya hemos dibujado todas las imágenes que podemos. Prueba mañana.",
  fr: "Nous avons dessiné toutes les images possibles pour aujourd'hui. Réessayez demain.",
  pt: "Hoje já desenhamos todas as imagens que podemos. Tente amanhã.",
  it: "Per oggi abbiamo disegnato tutte le immagini che possiamo. Riprova domani.",
  de: "Für heute haben wir alle Bilder gezeichnet, die möglich sind. Versuch es morgen wieder.",
};

const LONG: Record<Lang, string> = {
  en: "This letter is too long to save as an image. Open its link to read it or print it.",
  es: "Esta carta es demasiado larga para guardarla como imagen. Abre su enlace para leerla o imprimirla.",
  fr: "Cette lettre est trop longue pour l'enregistrer en image. Ouvrez son lien pour la lire ou l'imprimer.",
  pt: "Esta carta é longa demais para salvar como imagem. Abra o link para ler ou imprimir.",
  it: "Questa lettera è troppo lunga per salvarla come immagine. Apri il suo link per leggerla o stamparla.",
  de: "Dieser Brief ist zu lang, um ihn als Bild zu speichern. Öffne den Link, um ihn zu lesen oder zu drucken.",
};
const SLOW: Record<Lang, string> = {
  en: "Drawing this letter took too long. Try again in a while.",
  es: "Dibujar esta carta ha tardado demasiado. Prueba dentro de un rato.",
  fr: "Dessiner cette lettre a pris trop de temps. Réessayez dans un moment.",
  pt: "Desenhar esta carta demorou demais. Tente daqui a pouco.",
  it: "Disegnare questa lettera ha richiesto troppo tempo. Riprova tra un po'.",
  de: "Diesen Brief zu zeichnen hat zu lange gedauert. Versuch es später noch einmal.",
};

/** Words for somebody who tapped "download", a code for a program. */
const say = (req: Request, status: number, words: string, code: string, message: string, more: Record<string, string> = {}) => {
  const headers = { "cache-control": "no-store", "access-control-allow-origin": "*", ...more };
  return req.headers.get("accept")?.includes("text/html")
    ? new Response(words, { status, headers: { ...headers, "content-type": "text/plain; charset=utf-8" } })
    : Response.json({ error: { code, message } }, { status, headers });
};
export const noMoreImages = (req: Request, lang: Lang) =>
  say(req, 429, TODAY[lang], "daily_limit", "No more images can be drawn today, for everyone or for this connection. Try again after midnight UTC.", { "retry-after": String(untilTomorrow()) });
export const tooLong = (req: Request, lang: Lang) =>
  say(req, 422, LONG[lang], "too_long_to_draw", `Letters with more than ${MAX_DRAWN} characters of text, or very tall ones, can't be drawn as images. Their link works as always: share that, or shorten the letter.`);

/** What to answer when a drawing stopped halfway. What wasn't drawn goes back to the day's total; what was begun doesn't. */
export async function notDrawn(req: Request, lang: Lang, e: unknown, spent: Spent, of: number) {
  if (!(e instanceof NotDrawn)) throw e;
  const back = spent.back(of - Math.min(of, e.done + 1));
  after(() => back); // Vercel ends a request nobody waits for; this still has to be written
  await back;
  if (e.why === "long") return tooLong(req, lang);
  if (e.why === "slow") return say(req, 504, SLOW[lang], "drawing_timeout", "Drawing this letter took too long and was stopped. Try again later, or shorten it.");
  return new Response(null, { status: 499 }); // nobody is there to read it
}
