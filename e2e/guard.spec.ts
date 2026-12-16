import type { Page } from "@playwright/test";
import { axe, drafts, expect, noSideScroll, openEnvelope, panel, party, seed, test } from "./helpers";

/** What guards a letter that anyone can open: reporting it, a new edit link, clearing made-up answers, the day's totals. */
const other = () => ({ "x-forwarded-for": `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
const publish = async (page: Page, card = party()) => {
  const r = await page.request.post("/api/publish", { data: { card }, headers: other() });
  return (await r.json()) as { id: string; key: string };
};
const more = (page: Page) => panel(page).getByRole("button", { name: "Más", exact: true }).click();

test("every letter has a small link to report it, after it's open; a tap and it's done", async ({ page }) => {
  const { id } = await publish(page, party({ heading: { text: "Cena" } }));
  await page.goto(`/c/${id}`);
  const link = page.getByRole("link", { name: "Denunciar" });
  await openEnvelope(page);
  await expect(link).toBeVisible();
  await axe(page);
  await noSideScroll(page);
  await link.click();
  await expect(page.getByRole("heading", { name: "¿Denunciar esta carta?" })).toBeVisible();
  await axe(page);
  await page.getByRole("button", { name: "Denunciar" }).click();
  await expect(page.getByRole("status")).toHaveText("Gracias. Lo miraremos.");
  expect((await page.request.get(`/c/${id}`)).status(), "nobody can take a letter down this way").toBe(200);
});

test("a new edit link: asked for twice, the old one stops working, and the device that had it is told", async ({ page }) => {
  const id = await seed(page, { card: party({ heading: { text: "Cena" } }) });
  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const before = (await drafts(page))[0];
  await more(page);
  await panel(page).getByRole("button", { name: "Hacer un enlace de edición nuevo" }).click();
  await expect(panel(page).getByText(/dejará de funcionar para quien lo tenga/)).toBeVisible();
  expect((await drafts(page))[0].editKey, "nothing yet").toBe(before.editKey);
  await axe(page);
  await noSideScroll(page);
  await panel(page).getByRole("button", { name: "Hacerlo" }).click();
  await expect(panel(page).getByText(/nuevo está listo/)).toBeVisible();
  const after = (await drafts(page))[0];
  expect(after.editKey).not.toBe(before.editKey);
  expect(after.nextKey).toBeUndefined();
  expect([after.publishedId, (await page.request.get(`/c/${after.publishedId}`)).status()]).toEqual([before.publishedId, 200]);

  // a device that still has the one from before
  await page.evaluate((key) => { const all = JSON.parse(localStorage.getItem("me:drafts")!); all[0].editKey = key; localStorage.setItem("me:drafts", JSON.stringify(all)); }, before.editKey);
  await page.reload();
  await expect(panel(page).getByRole("alert")).toContainText("Este enlace de edición ya no funciona.");
  await page.goto(`/e/${before.publishedId}#${before.editKey}`);
  await expect(page.getByRole("heading", { name: "Este enlace de edición ya no funciona." })).toBeVisible();
  // opening the new one there puts it right
  await page.goto("/es");
  await page.goto(`/e/${before.publishedId}#${after.editKey}`);
  await page.waitForURL(/\/edit\//);
  expect((await drafts(page)).map((d) => d.editKey)).toEqual([after.editKey]);
});

test("the answer to a new edit link gets lost: this device gets back in by itself", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const before = (await drafts(page))[0];
  // it got there, and the connection went before the answer came back
  await page.route("**/api/card/*/key", async (r) => { await r.fetch(); await r.abort(); }, { times: 1 });
  await more(page);
  await panel(page).getByRole("button", { name: "Hacer un enlace de edición nuevo" }).click();
  await panel(page).getByRole("button", { name: "Hacerlo" }).click();
  await expect(panel(page).getByText("No ha funcionado. Inténtalo otra vez.")).toBeVisible();
  await page.reload();
  await expect.poll(async () => (await drafts(page))[0].editKey).not.toBe(before.editKey);
  await expect(panel(page).getByRole("alert")).toHaveCount(0);
});

test("made-up answers on the link for everyone can be cleared; guests' own stay", async ({ page }) => {
  const id = await seed(page, { card: party(), guests: [{ id: "ana001", name: "Ana" }] });
  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const pid = (await drafts(page))[0].publishedId as string;
  const say = (data: object) => page.request.post("/api/rsvp", { data: { id: pid, answer: "yes", ...data }, headers: other() });
  for (const name of ["Batman", "Robin"]) expect((await say({ name })).status()).toBe(204);
  expect((await say({ g: "ana001" })).status()).toBe(204);
  await page.reload();
  await expect(panel(page).getByText("Batman")).toBeVisible();
  await panel(page).getByRole("button", { name: "Borrar las respuestas del enlace para todos" }).click();
  await expect(panel(page).getByText("¿Borrar las 2 respuestas del enlace para todos?")).toBeVisible();
  await axe(page);
  await noSideScroll(page);
  await panel(page).getByRole("button", { name: "Borrar", exact: true }).click();
  await expect(panel(page).getByText("Batman")).toHaveCount(0);
  await expect(panel(page).getByRole("button", { name: "Borrar las respuestas del enlace para todos" })).toHaveCount(0);
  const { rsvps } = await (await page.request.get(`/api/card/${pid}`, { headers: { "x-edit-key": (await drafts(page))[0].editKey as string } })).json();
  expect(rsvps.answers.map((a: { guestId: string }) => a.guestId)).toEqual(["ana001"]);
});

test("the day's AI is used up: it says so kindly, and the way without it is right there", async ({ page }) => {
  await page.route("**/api/assistant", (r) => r.fulfill({ status: 429, json: { error: "today" } }));
  await page.goto("/es");
  await page.locator("#describe").fill("Mi cumple el viernes en casa con tarta");
  await page.getByRole("button", { name: "Crear invitación" }).click();
  await expect(page.getByText("Hoy ya no nos queda IA. Vuelve mañana o empieza sin ella.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Empezar sin IA" })).toBeVisible();
  await expect(page.locator("#describe")).toHaveValue("Mi cumple el viernes en casa con tarta");
});

test("a letter whose envelope says nothing still has a preview", async ({ page }) => {
  test.skip(test.info().project.name !== "1280", "doesn't depend on the width");
  const { id } = await publish(page, { ...party(), envelope: { blocks: { "front-tl": { id: "e1", type: "text", text: "", align: "left", italic: false } } } } as ReturnType<typeof party>);
  const r = await page.request.get(`/c/${id}/preview.png`);
  expect([r.status(), r.headers()["content-type"]]).toEqual([200, "image/png"]);
});
