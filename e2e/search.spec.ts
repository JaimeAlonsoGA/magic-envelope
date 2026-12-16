import type { APIRequestContext } from "@playwright/test";
import { expect, noSideScroll, test } from "./helpers";

/** What each page must say before any script runs: its title, an example with who, what and where, and a question. */
const HOME: Record<string, [path: string, h1: string, example: string[], question: string]> = {
  en: ["/", "Free online invitations", ["Grandad Joe is 80", "The Walnut Tree", "3 Church Road, Ludlow"], "Does each guest see their own name?"],
  es: ["/es", "Invitaciones online gratis", ["El abuelo Pepe cumple 80", "Mesón El Nogal", "Plaza de la Iglesia 3, Segovia"], "¿Cada invitado ve su nombre?"],
  fr: ["/fr", "Invitations en ligne gratuites", ["Papi Jo a 80 ans", "L’Auberge du Noyer", "3 place de l’Église, Beaune"], "Chaque invité voit-il son nom ?"],
  pt: ["/pt", "Convites online grátis", ["O vovô Zé faz 80", "Cantina da Nogueira", "Praça da Matriz, 3, Tiradentes"], "Cada convidado vê o próprio nome?"],
  it: ["/it", "Inviti online gratis", ["Nonno Beppe fa 80", "Trattoria del Noce", "Piazza della Chiesa 3, Lucca"], "Ogni ospite vede il suo nome?"],
  de: ["/de", "Kostenlose Online-Einladungen", ["Opa Jupp wird 80", "Gasthof Zum Nussbaum", "Kirchplatz 3, Celle"], "Sieht jeder Gast seinen Namen?"],
};
const BIRTHDAY: Record<string, [path: string, h1: string, examples: string[]]> = {
  en: ["/for/birthday", "Free birthday invitations", ["Vera is turning 6!", "Dan&#x27;s big 4-0", "Grandad Joe is 80"]],
  es: ["/es/invitaciones-de-cumpleanos", "Invitaciones de cumpleaños gratis", ["¡Vera cumple 6!", "Los 40 de Dani", "El abuelo Pepe cumple 80"]],
  fr: ["/fr/invitation-anniversaire", "Invitations d’anniversaire gratuites", ["Véra fête ses 6 ans !", "Les 40 ans de Damien", "Papi Jo a 80 ans"]],
  pt: ["/pt/convites-de-aniversario", "Convites de aniversário grátis", ["A Vera faz 6 anos!", "Os 40 do Daniel", "O vovô Zé faz 80"]],
  it: ["/it/inviti-compleanno", "Inviti di compleanno gratis", ["Vera compie 6 anni!", "I 40 di Dario", "Nonno Beppe fa 80"]],
  de: ["/de/geburtstagseinladungen", "Kostenlose Geburtstagseinladungen", ["Vera wird 6!", "Daniel wird 40", "Opa Jupp wird 80"]],
};

const get = async (request: APIRequestContext, path: string, agent = "Mozilla/5.0 (compatible; Googlebot/2.1)") => {
  const r = await request.get(path, { headers: { "user-agent": agent } });
  expect(r.status(), path).toBe(200);
  return r.text();
};
const unescape = (s: string) => s.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
const jsonLd = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const h1s = (html: string) => [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => unescape(m[1].replace(/<[^>]+>/g, "")));
/** The page as HTML, without its scripts: what is really on it. */
const body = (html: string) => unescape(html.replace(/<script[\s\S]*?<\/script>/g, ""));

for (const lang of Object.keys(HOME)) {
  test(`the server sends the words: ${lang}`, async ({ request }) => {
    test.skip(test.info().project.name !== "1280", "the HTML is the same at every size");
    const [path, h1, example, question] = HOME[lang];
    const html = await get(request, path);
    expect(h1s(html)).toEqual([h1]);
    for (const text of [...example, question, "Magic"]) expect(body(html)).toContain(text);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(unescape(html)).toMatch(new RegExp(`<title>${h1} · Magic Envelope</title>`));
    expect(html).toContain(`${lang === "en" ? "" : `/${lang}`}/og.png"`);
    const [app] = jsonLd(html);
    expect(app).toMatchObject({ "@type": "WebApplication", inLanguage: lang });
    for (const part of app.description.split(". ")) expect(body(html)).toContain(part.replace(/\.$/, ""));

    const [occasion, title, examples] = BIRTHDAY[lang];
    const page = await get(request, occasion);
    expect(h1s(page)).toEqual([title]);
    for (const text of [...examples, question]) expect(body(page)).toContain(unescape(text));
    expect((page.match(/<article /g) ?? []).length).toBeGreaterThanOrEqual(3);
    const [ld] = jsonLd(page);
    expect(ld.name).toBe(title);
    expect(body(page), "the description is on the page").toContain(ld.description);
    // every translation, and itself as the canonical
    expect((page.match(/<link rel="alternate" hrefLang="/gi) ?? []).length).toBe(7);
    expect(page).toMatch(new RegExp(`rel="canonical" href="[^"]*${occasion}"`));
    // a person gets the very same page a crawler does
    expect(body(await get(request, occasion, "Mozilla/5.0 (Macintosh)"))).toBe(body(page));

    const questions = await get(request, lang === "en" ? "/faq" : `/${lang}/faq`);
    const [faq] = jsonLd(questions);
    expect(faq["@type"]).toBe("FAQPage");
    for (const q of faq.mainEntity) {
      expect(body(questions)).toContain(q.name);
      expect(body(questions).replace(/<[^>]+>/g, "")).toContain(q.acceptedAnswer.text);
    }
    expect((await request.get(lang === "en" ? "/og.png" : `/${lang}/og.png`)).headers()["content-type"]).toBe("image/png");
  });
}

test("the sitemap lists every page that answers, and makes up no dates", async ({ request }) => {
  test.skip(test.info().project.name !== "1280");
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).not.toContain("<lastmod>");
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(urls).toHaveLength(6 * 11 + 3);
  for (const url of urls) expect((await request.get(url, { headers: { "user-agent": "Googlebot" } })).status(), url).toBe(200);
});

test("public pages: readable examples, questions that open, and one link per example", async ({ page }) => {
  for (const path of ["/es", "/es/invitaciones-de-boda", "/es/faq"]) {
    await page.goto(path);
    await noSideScroll(page);
    const question = page.locator("main > div details, main details").first();
    await question.locator("summary").click();
    await expect(question.locator("p")).toBeVisible();
  }
  await page.goto("/es/invitaciones-de-boda");
  const examples = page.getByRole("region", { name: "Ejemplos" }).getByRole("article");
  const size = await examples.getByText("¡Nos casamos!").evaluate((el) => parseFloat(getComputedStyle(el).fontSize) * ((el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1));
  expect(size, "readable").toBeGreaterThanOrEqual(11);
  await page.getByRole("link", { name: /^Pergamino/ }).click();
  await page.waitForURL(/\/edit\//);
});
