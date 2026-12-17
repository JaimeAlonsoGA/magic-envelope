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

test("a new edit link when somebody saved it to their account: it says so, and nothing changes", async ({ page }) => {
  const id = await seed(page, { card: party({ heading: { text: "Cena" } }) });
  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const before = (await drafts(page))[0];
  await page.route("**/api/card/*/key", (r) => r.fulfill({ status: 409, json: { error: "account" } })); // tests/account.test.mjs has the real one
  await more(page);
  await panel(page).getByRole("button", { name: "Hacer un enlace de edición nuevo" }).click();
  await expect(panel(page).getByText(/Lo que la protege es guardarla antes en la tuya/)).toBeVisible();
  await panel(page).getByRole("button", { name: "Hacerlo" }).click();
  await expect(panel(page).getByRole("alert")).toHaveText("Esta invitación está guardada en una cuenta y solo esa cuenta puede hacer un enlace nuevo. No ha cambiado nada.");
  await expect(panel(page).getByText(/nuevo está listo/)).toHaveCount(0);
  await axe(page);
  await noSideScroll(page);
  const after = (await drafts(page))[0];
  expect([after.editKey, after.nextKey]).toEqual([before.editKey, undefined]);
});

test("the link for everyone is full: the guest is told what to do, and so is the host", async ({ page }) => {
  const id = await seed(page, { card: party() });
  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const pid = (await drafts(page))[0].publishedId as string;
  expect((await page.request.post("/api/rsvp", { data: { id: pid, answer: "yes", name: "Batman" }, headers: other() })).status()).toBe(204);
  await page.route(`**/api/card/${pid}`, async (r) => { const got = await r.fetch(), body = await got.json(); await r.fulfill({ response: got, json: { ...body, rsvps: { ...body.rsvps, full: true } } }); });
  await page.reload();
  await expect(panel(page).getByRole("alert")).toContainText("El enlace para todos está lleno");
  await expect(panel(page).getByRole("button", { name: "Borrar las respuestas del enlace para todos" })).toBeVisible();
  await axe(page);
  await noSideScroll(page);

  await page.route("**/api/rsvp", (r) => r.fulfill({ status: 409, json: { error: "full" } }));
  await page.goto(`/c/${pid}`);
  await openEnvelope(page);
  await page.getByLabel("Tu nombre").fill("Ana");
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText("Este enlace ya no admite más respuestas. Pide el tuyo a quien te invita.")).toBeVisible();
  await axe(page);
});

test("a duplicate made on a second device tells the server at once that it has the pictures", async ({ page }) => {
  const up = await page.request.post("/api/upload", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") } }, headers: { ...other(), "x-browser": "another-device-000001" } });
  const { src } = (await up.json()) as { src: string }, base = party({ heading: { text: "Cena" } });
  const made = await page.request.post("/api/publish", { data: { card: { ...base, blocks: [...base.blocks, { id: "pic1", type: "image", src, shape: "wide" }] } }, headers: { ...other(), "x-browser": "another-device-000001" } });
  const { id, key } = (await made.json()) as { id: string; key: string };
  await page.goto(`/e/${id}#${key}`);
  await page.waitForURL(/\/edit\//);
  await page.goto("/es");
  const told = page.waitForResponse("**/api/pictures");
  await page.getByRole("button", { name: /Duplicar/ }).first().click();
  expect((await told).status()).toBe(204);
  expect((await page.request.delete(`/api/card/${id}`, { data: {}, headers: { "x-edit-key": key, "x-browser": "another-device-000001" } })).status()).toBe(204);
  expect((await page.request.get(src)).status()).toBe(200);
});

test("images of a letter: a long one downloads, one that is too long or too tall says why, and a huge envelope still has a preview", async ({ page }) => {
  test.skip(test.info().project.name !== "1280", "doesn't depend on the width");
  test.setTimeout(120_000);
  const words = "La tarde empieza en el jardín con algo frío, y luego bajamos al lago antes de que anochezca. ";
  const text = (t: string) => ({ ...party(), blocks: [{ id: "t1", type: "text", text: t, align: "left" }] }) as ReturnType<typeof party>;
  const image = (id: string) => page.request.get(`/api/v1/letters/${id}/image`, { headers: { accept: "text/html", ...other() }, timeout: 60_000 });
  const long = await image((await publish(page, text(words.repeat(210)))).id); // 19,500 characters
  expect([long.status(), long.headers()["content-type"]]).toEqual([200, "image/png"]);
  for (const t of [words.repeat(230), "a\n".repeat(3000)]) {
    const r = await image((await publish(page, text(t))).id);
    expect([r.status(), await r.text()]).toEqual([422, "Esta carta es demasiado larga para guardarla como imagen. Abre su enlace para leerla o imprimirla."]);
  }
  const { id } = await publish(page, { ...party(), envelope: { blocks: { "front-tl": { id: "e1", type: "text", text: "palabra ".repeat(5600), align: "left", italic: false } } } } as ReturnType<typeof party>);
  const before = Date.now(), r = await page.request.get(`/c/${id}/preview.png`);
  expect([r.status(), r.headers()["content-type"]]).toEqual([200, "image/png"]);
  expect(Date.now() - before).toBeLessThan(5000);
});
