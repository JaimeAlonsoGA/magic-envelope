import { expect, isWide, noSideScroll, panel, party, seed, test } from "./helpers";
import type { Locator, Page } from "@playwright/test";

const draft = (i: number, card: object) => ({ id: `draft0000${i}`, updatedAt: Date.now() - i * 1000, card });

test("previews share one height, cut from the top, with titles and details in line", async ({ page }) => {
  await seed(page);
  const long = party({ text: { text: "Este verano fuimos al pueblo. ".repeat(80) }, heading: { text: "Querida abuela, te escribo para contarte el verano entero" } });
  const short = { ...party(), blocks: [{ id: "h", type: "heading", text: "Hola", size: "xl", italic: false }] };
  await page.evaluate((d) => localStorage.setItem("me:drafts", JSON.stringify(d)), [draft(1, short), draft(2, long), draft(3, party()), draft(4, { ...short, style: "groovy" })]);
  await page.goto("/es");
  const tiles = page.locator("#yours li");
  await expect(tiles).toHaveCount(4);
  const box = (l: Locator) => l.evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width) }; }));
  const cards = await box(tiles.locator("[data-preview]"));
  expect(new Set(cards.map((c) => c.h)).size, "one height").toBe(1);
  // side by side: same top for the picture, the title and the line under it
  const titles = await box(tiles.locator("a span.line-clamp-2"));
  const details = await box(tiles.locator("a > span:last-child"));
  for (const row of new Set(cards.map((c) => c.y))) {
    const at = cards.flatMap((c, i) => (c.y === row ? [i] : []));
    for (const set of [titles, details]) expect(new Set(at.map((i) => set[i].y)).size).toBe(1);
  }
  // the long one fades out at the cut; the short one is whole
  const fade = await tiles.locator("[data-fade]").evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
  expect(fade[0]).toBe(0);
  expect(fade[1]).toBeGreaterThan(60);
  // never squashed: each sheet is as wide as its place
  const sheets = await box(tiles.locator("article"));
  sheets.forEach((s, i) => expect(Math.abs(s.w - cards[i].w)).toBeLessThanOrEqual(1));
  await noSideScroll(page);
});

test("the examples share one height too", async ({ page }) => {
  for (const path of ["/es", "/es/invitaciones-de-cumpleanos"]) {
    await page.goto(path);
    const h = await page.locator("[data-preview]").evaluateAll((all) => all.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(h.length).toBeGreaterThanOrEqual(3);
    expect(new Set(h).size).toBe(1);
  }
});

/** More opens, says Less, closes again; focus and the page stay where they were. */
async function moreLess(page: Page, scope: Locator, more: string | RegExp = "Más") {
  const button = scope.getByRole("button", { name: more, exact: typeof more === "string" });
  const handle = await button.elementHandle();
  const id = await button.getAttribute("aria-controls");
  const body = page.locator(`[id="${id}"]`);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(body).toBeHidden();
  // a phone's panel slides up: measured once it has arrived
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
  await button.scrollIntoViewIfNeeded();
  await button.focus();
  const top = async () => Math.round((await handle!.boundingBox())!.y);
  const before = await top();
  await page.keyboard.press("Enter");
  await expect(body).toBeVisible();
  expect(await handle!.textContent()).toContain("Menos");
  expect(await handle!.getAttribute("aria-expanded")).toBe("true");
  expect(Math.abs((await top()) - before), "doesn't jump").toBeLessThanOrEqual(1);
  expect(await handle!.evaluate((e) => e === document.activeElement), "keeps focus").toBe(true);
  await page.keyboard.press("Enter");
  await expect(body).toBeHidden();
  await expect(button).toBeFocused();
}

test("More turns into Less, and back, everywhere something opens", async ({ page }) => {
  const id = await seed(page, { card: party({ text: { text: "" }, heading: { text: "" }, date: { start: "" }, place: { name: "" }, signature: { text: "" } }) });
  await page.goto(`/edit/${id}`);
  // a wide screen marks what is missing on the invitation itself
  if (!isWide(page)) await moreLess(page, page.getByRole("region", { name: "Pendiente" }), /más/);
  if (!isWide(page)) await page.getByRole("navigation", { name: "Herramientas" }).getByRole("button", { name: "Estilo", exact: true }).click();
  await moreLess(page, panel(page));
  await page.goto(`/edit/${id}/invite`);
  await moreLess(page, isWide(page) ? panel(page) : page.locator("main"));
});
