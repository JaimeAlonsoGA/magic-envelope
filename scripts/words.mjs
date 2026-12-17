/**
 * How much there is to read: visible interface words per screen, in Spanish and English, on a desktop.
 *
 *   node scripts/words.mjs [http://localhost:3000] [out.json]
 *
 * Counted: text on screen and the placeholder of an empty field. Not counted: numbers, "Aa" samples of styles and fonts, what
 * only a screen reader gets, anything inside a closed section, and the person's own words (the invitation, names, dates).
 * Local servers only: it creates letters.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3];
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("This creates letters: use a local server.");

const WIDTH = 1280;
const OWN = "¤"; // marks the person's own words in the sample letter
const START = "2031-03-15T17:00";

const letter = (lang) => ({
  v: 1, lang, kind: "birthday", style: "confetti", seal: "icon:cake", sealShape: "scallop",
  blocks: [
    { id: "b-img", type: "image", src: "", shape: "wide" },
    { id: "b-head", type: "heading", text: "¤Vera", size: "xl", italic: false },
    { id: "b-text", type: "text", text: "¤Ven", align: "center", italic: false },
    { id: "b-date", type: "date", start: START, interactive: true },
    { id: "b-place", type: "place", name: "¤Chiquipark", address: "", interactive: true },
    { id: "b-count", type: "countdown", to: "" },
    { id: "b-rsvp", type: "rsvp", collect: true, channel: "whatsapp", contacts: { whatsapp: "", sms: "", email: "" }, interactive: true },
    { id: "b-sign", type: "signature", text: "¤Ana" },
  ],
});
const GUESTS = [{ id: "leo001", name: "¤Leo", phone: "+34600000001" }, { id: "mar001", name: "¤Martina" }, { id: "hug001", name: "¤Hugo", email: "hugo@example.com" }];

/** Runs in the page. `card`: count what's written on the letter too (a guest's page), or only its blank spots. */
function read({ scope, card, OWN, dateWords }) {
  const words = [];
  const add = (text, skipDates) => {
    for (const w of text.split(/\s+/)) {
      if (!/\p{L}/u.test(w) || w.includes(OWN)) continue;
      if (skipDates && dateWords.includes(w.toLowerCase().replace(/[^\p{L}]/gu, ""))) continue;
      words.push(w);
    }
  };
  const seen = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true }) && !el.closest(".sr-only, nextjs-portal, script, style") && el.textContent.trim() !== "Aa";
  for (const root of document.querySelectorAll(scope)) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement;
      if (!n.data.trim() || !seen(el) || el.closest("option")) continue;
      const on = el.closest(".print-card");
      if (on && !card && !el.closest(".border-dashed")) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      if (![...r.getClientRects()].some((b) => b.width > 1 && b.height > 1)) continue;
      add(n.data, !!on);
    }
    for (const f of root.querySelectorAll("input, textarea")) if (!f.value && f.placeholder && seen(f)) add(f.placeholder);
    for (const s of root.querySelectorAll("select")) if (seen(s)) add(s.selectedOptions[0]?.text ?? "");
  }
  return words;
}

const browser = await chromium.launch();
const result = {};
const texts = {};
for (const lang of ["es", "en"]) {
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 900 }, locale: lang === "es" ? "es-ES" : "en-GB", timezoneId: "Europe/Madrid", reducedMotion: "reduce" });
  await ctx.route((u) => u.hostname !== "localhost" && u.hostname !== "127.0.0.1", (r) => r.abort());
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await ctx.newPage();
  const dateWords = new Date(START).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const count = async (name, { scope = "body", card = false } = {}) => {
    await page.waitForTimeout(700);
    const w = await page.evaluate(read, { scope, card, OWN, dateWords });
    (result[name] ??= {})[lang] = w.length;
    (texts[name] ??= {})[lang] = w.join(" ");
  };
  const seed = async (more = {}) => {
    await page.goto(`${base}/llms.txt`);
    await page.evaluate((d) => localStorage.setItem("me:drafts", JSON.stringify([d])), { id: "draft00001", updatedAt: Date.now() - 1000, card: letter(lang), guests: GUESTS, ...more });
  };
  const home = lang === "en" ? "" : `/${lang}`;

  await page.goto(`${base}${home || "/"}`);
  await count("home");
  await page.goto(`${base}/new?lang=${lang}`);
  await count("start: occasion");
  await page.goto(`${base}/new?lang=${lang}&kind=birthday`);
  await count("start: style");

  await seed();
  await page.goto(`${base}/edit/draft00001`);
  await count("editor");
  // everything else happens in the panel beside it; the tools stay on top of it
  const tools = page.locator("[data-panel] nav button");
  const panel = { scope: "[data-panel]" };
  await tools.nth(0).click();
  await count("add", panel);
  await tools.nth(1).click();
  await count("style", panel);
  await page.locator("[data-panel] button[aria-controls][aria-expanded=false]").filter({ visible: true }).last().click();
  await count("style: more options", panel);
  const block = (id) => page.locator(`[aria-labelledby^="${id}-kind"]`);
  for (const [id, name] of [["b-date", "field: date"], ["b-place", "field: place"], ["b-rsvp", "field: reply"], ["b-img", "field: image"]]) {
    await block(id).click();
    await count(name, panel);
  }

  await page.goto(`${base}/edit/draft00001/invite`);
  await count("invite: before sending");
  const made = await (await page.request.post(`${base}/api/publish`, { data: { card: letter(lang), guests: GUESTS.map(({ id, name }) => ({ id, name })) } })).json();
  await page.request.post(`${base}/api/rsvp`, { data: { id: made.id, g: "leo001", answer: "yes" } });
  await page.request.post(`${base}/api/rsvp`, { data: { id: made.id, name: "¤Paco", device: "wordsdevice1", answer: "yes" } });
  await seed({ publishedId: made.id, editKey: made.key, publishedAt: Date.now(), sent: { leo001: Date.now(), mar001: Date.now() } });
  await page.goto(`${base}/edit/draft00001/invite`);
  await page.getByText("¤Paco").waitFor();
  await page.locator("[data-panel]").getByRole("button", { name: /^(Copiar|Copy)/ }).first().click();
  await count("invite: after sending");

  await page.goto(`${base}/c/${made.id}?g=mar001`);
  await count("guest: sealed", { card: true });
  const env = page.locator("main [role=button], main button").first();
  await env.click();
  await page.waitForTimeout(400);
  await env.click();
  await page.waitForTimeout(1200);
  await count("guest: open", { card: true });

  await page.goto(`${base}${lang === "en" ? "/for/birthday" : "/es/invitaciones-de-cumpleanos"}`);
  await count("occasion page (around the examples)");
  await page.goto(`${base}${home}/faq`);
  await count("questions page");
  await ctx.close();
}
await browser.close();

console.table(result);
if (out) writeFileSync(out, JSON.stringify({ width: WIDTH, result, texts }, null, 2));
