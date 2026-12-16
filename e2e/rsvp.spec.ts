import { drafts, expect, noSideScroll, openEnvelope, party, publish, seed, test } from "./helpers";

const leo = { id: "leo001", name: "Leo" };

test("reply from a personal link and from the shared one; the host sees both", async ({ page }) => {
  const { id, key } = await publish(page, party(), [leo, { id: "mar001", name: "Martina" }]);

  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByLabel("Tu nombre")).toHaveCount(0); // the link knows
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText("¡Gracias! Tu respuesta ha llegado.")).toBeVisible();
  await noSideScroll(page);

  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Quizás" }).click();
  await expect(page.getByText(/Escribe tu nombre/)).toBeVisible();
  await expect(page.getByLabel("Tu nombre")).toBeFocused();
  await page.getByLabel("Tu nombre").fill("Ana");
  await page.getByRole("button", { name: "Quizás" }).click();
  await expect(page.getByText("¡Gracias! Tu respuesta ha llegado.")).toBeVisible();
  // changing it replaces it, after a reload too
  await page.reload();
  await openEnvelope(page);
  await page.getByRole("button", { name: "Cambiar respuesta" }).click();
  await page.getByRole("button", { name: "No podré" }).click();
  await expect(page.getByText("¡Gracias! Tu respuesta ha llegado.")).toBeVisible();

  await page.goto(`/e/${id}#${key}`);
  await page.waitForURL(/\/edit\//);
  await page.getByRole("link", { name: "Invitar" }).click();
  await expect(page.locator("[data-guest=Leo]").getByText("Viene")).toBeVisible();
  await expect(page.getByText("Ana")).toBeVisible();
  await expect(page.getByText("1 viene")).toBeVisible();
  await expect(page.getByText("1 no puede")).toBeVisible();
  await expect(page.getByText("1 sin responder")).toBeVisible();
});

test("a reply that doesn't arrive says so, and can be tried again", async ({ page }) => {
  const { id } = await publish(page, party(), [leo]);
  await page.route("**/api/rsvp", (r) => r.abort());
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText(/Tu respuesta no ha llegado/)).toBeVisible();
  await page.unroute("**/api/rsvp");
  await page.getByRole("button", { name: "Intentar otra vez" }).click();
  await expect(page.getByText("¡Gracias! Tu respuesta ha llegado.")).toBeVisible();
});

test("with a contact, writing to the host is an extra after replying", async ({ page }) => {
  const { id } = await publish(page, party({ rsvp: { contacts: { whatsapp: "+34600000000", sms: "", email: "" } } }), [leo]);
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByText("Escribir también por WhatsApp")).toHaveCount(0);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByRole("button", { name: "Escribir también por WhatsApp" })).toBeVisible();
});

test("the API checks names and never tells what anyone replied", async ({ page }) => {
  const { id } = await publish(page, party(), [leo]);
  const reply = (data: object) => page.request.post("/api/rsvp", { data: { id, ...data } });
  const ok = await reply({ g: "leo001", answer: "no" });
  expect(ok.status()).toBe(204);
  expect(await ok.text()).toBe("");
  expect((await reply({ answer: "yes", name: "‮\u0000 " })).status()).toBe(400);
  expect((await reply({ answer: "yes", name: "x".repeat(60) })).status()).toBe(400);
  expect((await reply({ answer: "maybe so", name: "Ana" })).status()).toBe(400);
  expect((await page.request.get(`/api/card/${id}`)).status()).toBe(403);
  const html = await (await page.request.get(`/c/${id}?g=leo001`)).text();
  expect(html).not.toMatch(/"rsvps"|"answers"/);
  const statuses = [];
  for (let i = 0; i < 32; i++) statuses.push((await reply({ answer: "yes", name: `Ana ${i}`, device: "abcdefghij12" })).status());
  expect(statuses.at(-1)).toBe(429);
});

test("an old published letter stays as it was until its host updates it", async ({ page }) => {
  // published before replies worked without a contact: no `collect`, nobody to write to
  const card = party({ rsvp: { collect: undefined } });
  const { id, key } = await publish(page, card, [leo]);
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByRole("heading", { name: "¡Cumplo 6 años!" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Allí estaré" })).toHaveCount(0);
  expect((await page.request.post("/api/rsvp", { data: { id, g: "leo001", answer: "yes" } })).status()).toBe(409);

  const draft = await seed(page, { card, guests: [leo], publishedId: id, editKey: key, publishedAt: Date.now() + 1000 });
  await page.goto(`/edit/${draft}`);
  await expect(page.getByText(/ya pueden responder/)).toBeVisible();
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByText(/Actualizada/)).toBeVisible();
  expect((await drafts(page))[0].publishedId).toBe(id); // same link
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByRole("button", { name: "Allí estaré" })).toBeVisible();
});

test("an old published letter with a contact still takes replies", async ({ page }) => {
  const { id } = await publish(page, party({ rsvp: { collect: undefined, contacts: { whatsapp: "+34600000000", sms: "", email: "" } } }), [leo]);
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText("¡Gracias! Tu respuesta ha llegado.")).toBeVisible();
});
