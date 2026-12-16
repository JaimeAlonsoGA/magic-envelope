import "server-only";
import { untilTomorrow } from "./budget.server";
import type { Lang } from "./model";

const TODAY: Record<Lang, string> = {
  en: "We've drawn all the images we can for today. Try again tomorrow.",
  es: "Hoy ya hemos dibujado todas las imágenes que podemos. Prueba mañana.",
  fr: "Nous avons dessiné toutes les images possibles pour aujourd'hui. Réessayez demain.",
  pt: "Hoje já desenhamos todas as imagens que podemos. Tente amanhã.",
  it: "Per oggi abbiamo disegnato tutte le immagini che possiamo. Riprova domani.",
  de: "Für heute haben wir alle Bilder gezeichnet, die möglich sind. Versuch es morgen wieder.",
};

/** No more images today: words for somebody who tapped "download", a code for a program. */
export function noMoreImages(req: Request, lang: Lang) {
  const headers = { "retry-after": String(untilTomorrow()), "cache-control": "no-store", "access-control-allow-origin": "*" };
  return req.headers.get("accept")?.includes("text/html")
    ? new Response(TODAY[lang], { status: 429, headers: { ...headers, "content-type": "text/plain; charset=utf-8" } })
    : Response.json({ error: { code: "daily_limit", message: "No more images can be drawn today, for everyone or for this connection. Try again after midnight UTC." } }, { status: 429, headers });
}
