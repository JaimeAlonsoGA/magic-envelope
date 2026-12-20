import type { Locator, Page } from "@playwright/test";
import { expect, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";

/** The rule in AGENTS.md: side by side, the same height; in one column, the same width. */
test.beforeEach(() => test.skip(!["390", "1440"].includes(test.info().project.name), "a phone and a computer"));

const LANGS = ["es", "en", "fr", "pt", "it", "de"];
const ana = { id: "ana001", name: "Ana" };
/** Measures some buttons (icon-only ones aside) and says how they stand. */
async function even(buttons: Locator): Promise<"row" | "column"> {
  await expect(buttons.first()).toBeVisible();
  await buttons.page().evaluate(() => Promise.all([document.fonts.ready, ...document.getAnimations().map((a) => a.finished.catch(() => {}))]));
  const all = await buttons.evaluateAll((els) => els.filter((e) => e.getClientRects().length && (e as HTMLElement).dataset.size !== "icon").map((e) => {
    const r = e.getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, height: r.height, fits: e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1, says: e.textContent };
  }));
  expect(all.length).toBeGreaterThan(1);
  for (const x of all) {
    expect(x.fits, `"${x.says}" fits in its button`).toBe(true);
    for (const y of all) {
      if (Math.abs(x.top - y.top) < 4) expect(Math.abs(x.height - y.height), `height of "${x.says}" and "${y.says}"`).toBeLessThanOrEqual(1);
      else if (Math.abs(x.left - y.left) < x.width) expect(Math.abs(x.width - y.width), `width of "${x.says}" and "${y.says}"`).toBeLessThanOrEqual(1);
    }
  }
  return all.every((x) => Math.abs(x.top - all[0].top) < 4) ? "row" : "column";
}
/** A group is a whole row or a whole column, never a row with one left over. */
async function group(g: Locator) {
  const is = await even(g.locator(":scope > *"));
  expect(await g.getAttribute("data-actions")).toBe(is);
  // in a row every label is on one line: if one doesn't fit, they all go in a column
  if (is === "row") expect(await g.locator(":scope > *").evaluateAll((els) => els.filter((e) => {
    const words = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (words.nextNode()) { range.selectNodeContents(words.currentNode); const r = [...range.getClientRects()]; if (r.some((x) => Math.abs(x.top - r[0].top) > 8)) return true; }
    return false;
  }).map((e) => e.textContent)), "words on two lines in a row").toEqual([]);
  return is;
}
const letter = (lang: string) => ({
  v: 1, lang, kind: "letter", style: "botanical", seal: "icon:heart", sealShape: "round",
  blocks: [{ id: "b-head", type: "heading", text: "Ana", size: "xl", italic: false }, { id: "b-sign", type: "signature", text: "Vera" },
    // it answers on WhatsApp: once sent, telling Vera there stands beside Done
    { id: "b-rsvp", type: "rsvp", collect: true, channel: "whatsapp", contacts: { whatsapp: "+34611111111", sms: "", email: "" }, interactive: true }, { id: "b-reply", type: "reply" }],
});
async function write(page: Page) {
  await page.locator("dialog textarea").fill("Hola");
  await page.locator("dialog input").first().fill("Ana");
  await page.locator("dialog [type=submit]").click();
  await expect(page.locator("[data-envelope=closed]")).toBeVisible();
}
/** Opens an envelope in any language. */
async function open(page: Page) {
  await expect(async () => {
    const { width, height } = page.viewportSize()!;
    if (await page.locator("main.reveal > [inert]").count()) await page.mouse.click(width / 2, height / 2);
    await expect(page.locator("main.reveal > [inert]")).toHaveCount(0, { timeout: 2500 });
  }).toPass({ timeout: 20_000 });
}

for (const lang of LANGS) test(`replying, in ${lang}: the closed envelope, the sent letter and the answer`, async ({ page, isMobile }) => {
  const card = letter(lang), { id, key } = await publish(page, card, [ana]);
  await page.goto(`/c/${id}?g=ana001`);
  await open(page);
  await page.locator("[data-reply] button").click();
  await write(page);
  const closed = page.locator("[data-writer=sealed] [data-actions]");
  const stands = await group(closed);
  if (lang === "es" || !isMobile) expect(stands).toBe("row");
  await noSideScroll(page);
  await closed.locator("button").last().click();
  await group(page.locator("[data-writer=sent] [data-actions]"));
  // whoever wrote the first letter reads it, and can answer
  await seed(page, { card, publishedId: id, editKey: key, guests: [ana], publishedAt: Date.now() });
  await page.goto("/edit/draft00001/invite");
  await page.locator("[data-letter]").first().click();
  await expect(page.locator("main.reveal")).toBeVisible();
  await open(page);
  await group(page.locator("footer [data-actions]"));
  await noSideScroll(page);
});

test("every button on a letter", async ({ page, isMobile }) => {
  const place = { address: "Calle Mayor 1, Madrid" }, card = party({ place });
  card.blocks.push({ id: "b-link", type: "link", label: "La lista de canciones que escucharemos toda la tarde", href: "https://example.com/a", icon: "music", interactive: true } as never, { id: "b-reply", type: "reply" } as never);
  const { id } = await publish(page, card);
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  expect(await even(page.locator(".print-card [data-actions=column] > *"))).toBe("column");
  expect(await group(page.locator("[data-rsvp] [role=group]"))).toBe(isMobile ? "column" : "row");
});

test("the panel of a picture and of what to wear", async ({ page }) => {
  const card = party();
  card.blocks.push({ id: "b-img", type: "image", src: "", shape: "wide" } as never, { id: "b-dress", type: "dress", text: "", board: [] } as never);
  await seed(page, { card });
  await page.goto("/edit/draft00001");
  await page.locator("[aria-labelledby^=b-img]").first().click();
  await group(panel(page).locator("[data-actions]"));
  await page.goto("/edit/draft00001");
  await page.locator("[aria-labelledby^=b-dress]").first().click();
  await even(panel(page).locator("[data-size=sm]"));
});

test("inviting: what is sent and what is asked stand as wide as each other", async ({ page }) => {
  await seed(page, { card: party({ rsvp: null }), guests: [ana, { id: "hugo01", name: "Hugo", email: "hugo@example.com" }] });
  await page.goto("/edit/draft00001/invite");
  await expect(panel(page).getByRole("button", { name: "Preguntar quién viene" })).toBeVisible();
  expect(await even(panel(page).locator("[data-size]:not([data-size=icon]):not([type=submit])"))).toBe("column");
  const add = panel(page).locator("form").first();
  const [name, contact, button] = await Promise.all([add.getByRole("combobox").boundingBox(), add.getByRole("textbox").boundingBox(), add.locator("button").boundingBox()]);
  expect(Math.abs(name!.height - button!.height)).toBeLessThanOrEqual(2);
  expect(Math.abs(contact!.height - button!.height)).toBeLessThanOrEqual(2);
});

for (const lang of LANGS) test(`getting in, in ${lang}: with Google and with a code, as wide and as tall`, async ({ page }) => {
  await page.goto(lang === "en" ? "/" : `/${lang}`);
  await page.locator("button:has(svg.lucide-circle-user-round)").click();
  const ways = page.locator("dialog .google-button, dialog [type=submit]");
  await expect(ways).toHaveCount(2);
  expect(await even(ways)).toBe("column");
  const [a, b] = await ways.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
  expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
});
