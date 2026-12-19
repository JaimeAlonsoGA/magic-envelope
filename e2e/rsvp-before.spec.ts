import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, openEnvelope, party, publish, seed, test } from "./helpers";

/**
 * Letters sent before guests answered on the letter. Their hosts watch WhatsApp, SMS or email, so an answer
 * still opens that message, and is saved too. The fixtures are what that code stored.
 */
const before = JSON.parse(readFileSync("tests/fixtures/letters-before-replies.json", "utf8")) as
  Record<string, { key: string; stored: { card: { blocks: Record<string, unknown>[] }; guests: { id: string; name: string }[] } }>;
const placed: string[] = [];
/** Puts one in the server's local store, as if it had been there all along. */
function old(name: string) {
  const id = `old-${Math.random().toString(36).slice(2, 10)}`, { key, stored } = before[name];
  mkdirSync(".data/cards", { recursive: true });
  writeFileSync(`.data/cards/${id}.json`, JSON.stringify(stored));
  placed.push(id);
  return { ...stored, id, key };
}
test.afterAll(() => placed.forEach((id) => { rmSync(`.data/cards/${id}.json`, { force: true }); rmSync(`.data/rsvp/${id}`, { force: true, recursive: true }); }));

/** Every address the page opens: in a tab, or handed to the phone. */
async function watch(page: Page) {
  await page.addInitScript(() => {
    const opened: string[] = ((window as unknown as { opened: string[] }).opened = []);
    const open = window.open.bind(window), click = HTMLAnchorElement.prototype.click;
    window.open = (url, ...rest) => { opened.push(String(url)); return open(url, ...rest); };
    HTMLAnchorElement.prototype.click = function () { if (/^(mailto|sms):/.test(this.href)) opened.push(this.href); else click.call(this); };
  });
}
const opened = (page: Page) => page.evaluate(() => (window as unknown as { opened: string[] }).opened.map((u) => decodeURIComponent(u.replaceAll("+", " "))));
const answers = async (page: Page, { id, key }: { id: string; key: string }) =>
  ((await (await page.request.get(`/api/card/${id}`, { headers: { "x-edit-key": key } })).json()).rsvps.answers as { name: string; answer: string }[]).map((a) => `${a.name}: ${a.answer}`);
const yes = (page: Page) => page.getByRole("button", { name: "Allí estaré" });
const saved = (page: Page) => expect(page.getByText("¡Gracias! Ha llegado.")).toBeVisible();

for (const [name, to] of [
  ["whatsapp", /^https:\/\/(web\.whatsapp\.com\/send\?phone=34600000000|wa\.me\/34600000000)/], ["sms", /^sms: ?34600000000/], ["email", /^(https:\/\/mail\.google\.com\/mail|mailto:host@example\.com)/],
  ["api", /whatsapp|wa\.me/], ["mcp", /whatsapp|wa\.me/],
] as const) {
  test(`before: an answer opens the message and is saved (${name})`, async ({ page }) => {
    const letter = old(name);
    await watch(page);
    await page.goto(`/c/${letter.id}?g=${letter.guests[0].id}`);
    await openEnvelope(page);
    await yes(page).click();
    await saved(page);
    await expect(page.getByRole("button", { name: "Añadir una nota" })).toHaveCount(0); // they can write it in the message
    const urls = await opened(page);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toMatch(to);
    expect(urls[0]).toContain("— Leo");
    expect(await answers(page, letter)).toEqual(["Leo: yes"]);
  });
}

test("before: the message opens even if the answer can't be saved, and trying again only saves", async ({ page }) => {
  const letter = old("whatsapp");
  await watch(page);
  let release = () => {};
  const waiting = new Promise<void>((ok) => { release = ok; });
  await page.route("**/api/rsvp", async (r) => { await waiting; await r.abort(); });
  await page.goto(`/c/${letter.id}?g=leo001`);
  await openEnvelope(page);
  await yes(page).click();
  await expect.poll(() => opened(page)).toHaveLength(1); // not waiting for the answer to be saved
  release();
  await expect(page.getByText(/No ha llegado/)).toBeVisible();
  await page.unroute("**/api/rsvp");
  await page.getByRole("button", { name: "Intentar otra vez" }).click();
  await saved(page);
  expect(await opened(page)).toHaveLength(1);
  expect(await answers(page, letter)).toEqual(["Leo: yes"]);
});

test("before: the shared link asks for a name, and changing the answer tells the host again", async ({ page }) => {
  const letter = old("whatsapp");
  await watch(page);
  await page.goto(`/c/${letter.id}`);
  await openEnvelope(page);
  await yes(page).click();
  await expect(page.getByText(/Escribe tu nombre/)).toBeVisible();
  expect(await opened(page)).toHaveLength(0);
  await page.getByLabel("Tu nombre").fill("Ana");
  await yes(page).click();
  await saved(page);
  await page.getByRole("button", { name: "Cambiar respuesta" }).click();
  await page.getByRole("button", { name: "No podré" }).click();
  await saved(page);
  const urls = await opened(page);
  expect(urls).toHaveLength(2);
  for (const u of urls) expect(u).toContain("— Ana");
  expect(await answers(page, letter)).toEqual(["Ana: no"]);
});

test("before: editing it on this version changes nothing about how it answers", async ({ page }) => {
  const letter = old("whatsapp");
  const draft = await seed(page, { card: letter.card, guests: letter.guests, publishedId: letter.id, editKey: letter.key, publishedAt: Date.now() + 1000 });
  await page.goto(`/edit/${draft}`);
  await page.locator(".print-card").getByText("¡Cumplo 6 años!").click();
  await page.locator("[data-panel]").getByRole("textbox").first().fill("¡Cumplo 7 años!");
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByText(/Actualizada/)).toBeVisible();
  await watch(page);
  await page.goto(`/c/${letter.id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByRole("heading", { name: "¡Cumplo 7 años!" })).toBeVisible();
  await yes(page).click();
  await saved(page);
  expect(await opened(page)).toHaveLength(1);
});

test("new: the answer is saved and nothing opens until the guest asks for it", async ({ page }) => {
  const letter = await publish(page, party({ rsvp: { contacts: { whatsapp: "+34600000000", sms: "", email: "" } } }), [{ id: "leo001", name: "Leo" }]);
  await watch(page);
  await page.goto(`/c/${letter.id}?g=leo001`);
  await openEnvelope(page);
  await yes(page).click();
  await saved(page);
  expect(await opened(page)).toHaveLength(0);
  await page.getByRole("button", { name: "Escribir también por WhatsApp" }).click();
  expect(await opened(page)).toHaveLength(1);
  expect(await answers(page, letter)).toEqual(["Leo: yes"]);
});
