import type { APIRequestContext } from "@playwright/test";
import { expect, noSideScroll, test } from "./helpers";

/** What each page must say before any script runs: its title, an example with who, what and where, and a question. */
const HOME: Record<string, [path: string, h1: string, title: string, leads: string, example: string[], question: string]> = {
  en: ["/", "Free online invitations", "Free online invitations for events, launches and parties", "Events, launches, letters and parties", ["Small talks on big cities", "The Reading Room", "Tiller opens its beta"], "Does each guest see their own name?"],
  es: ["/es", "Invitaciones online gratis", "Invitaciones online gratis para eventos y fiestas", "Eventos, lanzamientos, cartas y fiestas", ["Charlas cortas, ciudades grandes", "Sala de lectura"], "¿Cada invitado ve su nombre?"],
  fr: ["/fr", "Invitations en ligne gratuites", "Invitations en ligne gratuites : événements, fêtes", "Événements, lancements, lettres et fêtes", ["Petites conférences, grandes villes", "La Salle de lecture"], "Chaque invité voit-il son nom ?"],
  pt: ["/pt", "Convites online grátis", "Convites online grátis para eventos e festas", "Eventos, lançamentos, cartas e festas", ["Conversas curtas, cidades grandes", "Sala de Leitura"], "Cada convidado vê o próprio nome?"],
  it: ["/it", "Inviti online gratis", "Inviti online gratis per eventi e feste", "Eventi, lanci, lettere e feste", ["Piccoli discorsi, grandi città", "Sala di lettura"], "Ogni ospite vede il suo nome?"],
  de: ["/de", "Kostenlose Online-Einladungen", "Kostenlose Online-Einladungen für Events und Partys", "Events, Launches, Briefe und Partys", ["Kurze Vorträge, große Städte", "Der Lesesaal"], "Sieht jeder Gast seinen Namen?"],
};
/** The list of occasions and the gallery of styles. */
const LISTS: Record<string, [index: string, gallery: string]> = {
  en: ["/for", "/styles"], es: ["/es/ocasiones", "/es/estilos"], fr: ["/fr/occasions", "/fr/styles"],
  pt: ["/pt/ocasioes", "/pt/estilos"], it: ["/it/occasioni", "/it/stili"], de: ["/de/anlaesse", "/de/stile"],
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
    const [path, h1, full, leads, example, question] = HOME[lang];
    const html = await get(request, path);
    expect(h1s(html)).toEqual([h1]);
    for (const text of [...example, leads, question, "Magic"]) expect(body(html)).toContain(text);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(unescape(html)).toMatch(new RegExp(`<title>${full} · Magic Envelope</title>`));
    expect(html).toContain(`${lang === "en" ? "" : `/${lang}`}/og.png"`);
    const [app] = jsonLd(html);
    expect(app).toMatchObject({ "@type": "WebApplication", inLanguage: lang });
    for (const part of app.description.split(". ")) expect(body(html)).toContain(part.replace(/\.$/, ""));

    const [occasion, heading, examples] = BIRTHDAY[lang];
    const page = await get(request, occasion);
    expect(h1s(page)).toEqual([heading]);
    for (const text of examples) expect(body(page)).toContain(unescape(text));
    expect((page.match(/<article /g) ?? []).length).toBeGreaterThanOrEqual(3);
    const [ld] = jsonLd(page);
    expect(ld.name).toBe(heading);
    expect(body(page), "the description is on the page").toContain(ld.description);
    // every translation, and itself as the canonical
    expect((page.match(/<link rel="alternate" hrefLang="/gi) ?? []).length).toBe(7);
    expect(page).toMatch(new RegExp(`rel="canonical" href="[^"]*${occasion}"`));
    // a person gets the very same page a crawler does
    expect(body(await get(request, occasion, "Mozilla/5.0 (Macintosh)"))).toBe(body(page));

    for (const list of LISTS[lang]) {
      const html = await get(request, list);
      expect(h1s(html)).toHaveLength(1);
      expect(html).toContain(`<html lang="${lang}"`);
      const [ld] = jsonLd(html);
      expect(ld["@type"]).toBe("CollectionPage");
      expect(body(html)).toContain(ld.description);
      for (const item of ld.mainEntity.itemListElement) expect(body(html), item.name).toContain(item.name);
      expect((html.match(/<link rel="alternate" hrefLang="/gi) ?? []).length).toBe(7);
      expect(html).toMatch(new RegExp(`rel="canonical" href="[^"]*${list}"`));
    }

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
  // home, questions, occasions, styles and privacy in six languages; 26 occasions in six and quinceañera in three; the developers page, llms.txt and the schema
  expect(urls).toHaveLength(6 * 5 + 26 * 6 + 3 + 3);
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
  await page.getByRole("link", { name: /^Pergamino/ }).first().click();
  await page.waitForURL(/\/edit\//);
});

test("every occasion's page says something of its own", async ({ request }) => {
  test.skip(test.info().project.name !== "1280");
  test.slow();
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const english = urls.filter((u) => u.startsWith("/for/"));
  expect(english).toHaveLength(27);
  const seen = { title: new Map<string, string>(), intro: new Map<string, string>(), words: new Map<string, string>(), question: new Map<string, string>(), example: new Map<string, string>() };
  const once = (of: Map<string, string>, text: string, url: string) => { expect(of.get(text), `${url} repeats “${text}”`).toBeUndefined(); of.set(text, url); };
  const lists = new Set(Object.values(LISTS).flat());
  const others = urls.filter((u) => /^\/(es|fr|pt|it|de)\/(?!faq$|privac|confidentialite$|datenschutz$)/.test(u) && !lists.has(u));
  expect(others).toHaveLength(26 * 5 + 2);
  for (const url of [...english, ...others]) {
    const html = await get(request, url), text = body(html);
    const [page, faq] = jsonLd(html);
    once(seen.title, html.match(/<title>(.*?)<\/title>/)![1], url);
    once(seen.intro, page.description, url);
    expect(faq.mainEntity.length, url).toBeGreaterThanOrEqual(2);
    for (const q of faq.mainEntity) { once(seen.question, `${url.slice(0, 4)} ${q.name}`, url); expect(text.replace(/<[^>]+>/g, "")).toContain(q.acceptedAnswer.text); }
    const words = [...text.matchAll(/<p class="break-words text-lg leading-relaxed">(.*?)<\/p>/g)].map((m) => m[1]);
    expect(words, url).toHaveLength(3);
    for (const w of words) once(seen.words, `${url.slice(0, 4)} ${w}`, url);
    once(seen.example, `${url.slice(0, 4)} ${text.match(/<article [\s\S]*?<\/article>/)![0].replace(/<[^>]+>/g, "")}`, url);
  }
});

test("an occasion's page: copy its words, start from its example, go on to the list and the styles", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t: string) => void ((window as unknown as { copied: string }).copied = t) } }));
  await page.goto("/for/loveletter");
  await noSideScroll(page);
  const first = page.getByRole("region", { name: "Words to copy" }).getByRole("listitem").first();
  await expect(async () => {
    await first.getByRole("button", { name: "Copy" }).click();
    await expect(first.getByRole("button")).toContainText("Copied", { timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe(await first.locator("p").innerText());
  await expect(page.getByRole("link", { name: "Write it" })).toHaveAttribute("href", /kind=loveletter/);

  await page.getByRole("link", { name: "More styles" }).click();
  await page.waitForURL("/styles");
  await noSideScroll(page);
  await expect(page.locator("main > ul > li")).toHaveCount(42);
  const heights = await page.locator("[data-preview]").evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().height)))]);
  expect(heights, "one height for all").toHaveLength(1);

  await page.goto("/for");
  await noSideScroll(page);
  await expect(page.locator("main section li")).toHaveCount(40);
  await page.getByRole("link", { name: /^Game night/ }).click(); // no page of its own: straight to the app, which asks for the style
  await page.waitForURL(/\/new\?kind=gamenight/);
  await page.getByRole("button", { name: "Create invitation" }).click();
  await page.waitForURL(/\/edit\//);
});

test("the gallery doesn't draw the styles out of sight, so it doesn't load their fonts", async ({ page }) => {
  await page.goto("/styles");
  const drawn = (i: number) => page.locator("main > ul > li").nth(i).locator("h2").last().evaluate((el) => el.checkVisibility({ contentVisibilityAuto: true } as CheckVisibilityOptions));
  expect(await drawn(0)).toBe(true);
  expect(await drawn(41)).toBe(false);
  await expect.poll(async () => { await page.locator("main > ul > li").last().evaluate((el) => el.scrollIntoView({ block: "center" })); return drawn(41); }).toBe(true);
});
