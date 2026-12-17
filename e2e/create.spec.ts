import { clipboard, drafts, expect, noSideScroll, party, seed, test } from "./helpers";

test("describe it, then invite: from a sentence to a working link", async ({ page }) => {
  let asked = "";
  await page.route("**/api/assistant", async (r) => {
    asked = r.request().postDataJSON().text;
    await r.fulfill({ json: { card: party(), guests: [{ id: "leo001", name: "Leo" }, { id: "mar001", name: "Martina" }], notes: "", imagePrompts: {} } });
  });
  const started = Date.now();
  let taps = 0;
  const tap = async (role: "button" | "link", name: string) => { taps++; await page.getByRole(role, { name, exact: true }).first().click(); };

  await page.goto("/es");
  await noSideScroll(page);
  await page.getByLabel("¿Qué quieres celebrar?").fill("Cumple de Vera, 6 años, el 15 de marzo a las 17:00 en Chiquipark. Vienen Leo y Martina.");
  await tap("button", "Crear invitación");
  await page.waitForURL(/\/edit\/[\w-]+$/);
  expect(asked).toContain("Vera");
  await noSideScroll(page);
  await tap("link", "Invitar");
  await page.waitForURL(/\/invite$/);
  expect((await drafts(page))[0].publishedId, "opening the page must not publish").toBeUndefined();
  await tap("button", "Copiar enlace");
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  console.log(`[${test.info().project.name}] sentence to link: ${taps} taps, ${((Date.now() - started) / 1000).toFixed(1)} s (AI answer mocked)`);

  const link = await clipboard(page);
  const id = (await drafts(page))[0].publishedId;
  expect(link).toMatch(new RegExp(`/c/${id}$`));
  expect((await page.request.get(link)).ok()).toBe(true);
  await noSideScroll(page);
});

test("an idea fills in a sentence to complete, and one's own words can be brought back", async ({ page }) => {
  await page.goto("/es");
  const box = page.getByLabel("¿Qué quieres celebrar?");
  await box.fill("Mi propia frase");
  await page.getByRole("button", { name: "Cumpleaños" }).click();
  await expect(box).toHaveValue(/\[nombre\]/);
  await expect.poll(() => box.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd))).toBe("[nombre]");
  await page.keyboard.type("Vera"); // the first gap is selected: typing replaces it
  await expect(box).toHaveValue(/^Cumpleaños de Vera, el \[día\]/);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(box).toHaveValue("Mi propia frase");
});

test("what is written before the page has finished loading stays", async ({ page }) => {
  let load = () => {};
  const loading = new Promise<void>((ok) => { load = ok; });
  await page.route("**/_next/static/**/*.js*", async (r) => { await loading; await r.continue(); });
  await page.goto("/es", { waitUntil: "commit" });
  const box = page.getByLabel("¿Qué quieres celebrar?");
  await box.fill("Mi propia frase");
  load();
  // the page answers: it has loaded, and it knows what was written
  const more = page.getByRole("button", { name: "Más", exact: true }).first();
  await expect(async () => { await more.click(); await expect(page.getByRole("button", { name: "Menos", exact: true }).first()).toBeVisible({ timeout: 500 }); }).toPass();
  await expect(box).toHaveValue("Mi propia frase");
  await page.getByRole("button", { name: "Cumpleaños", exact: true }).click();
  await expect(box).toHaveValue(/\[nombre\]/);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(box).toHaveValue("Mi propia frase");
});

test("what arrives without a key press (dictation, a suggestion) stays, even if the page is drawn again right then", async ({ page }) => {
  let asked = "";
  await page.route("**/api/assistant", (r) => { asked = r.request().postDataJSON().text; return r.fulfill({ status: 502, json: { error: "x" } }); });
  await seed(page);
  // before the app hears of the text, the invitations listed below change in another tab
  await page.addInitScript(() => document.addEventListener("input", () => {
    const [d] = JSON.parse(localStorage.getItem("me:drafts")!);
    localStorage.setItem("me:drafts", JSON.stringify([{ ...d, updatedAt: d.updatedAt + 1 }]));
    dispatchEvent(new StorageEvent("storage", { key: "me:drafts" }));
  }, true));
  await page.goto("/es");
  await expect(page.getByRole("heading", { name: "Tus invitaciones" })).toBeVisible(); // loaded
  const box = page.getByLabel("¿Qué quieres celebrar?");
  await box.fill("Cena en casa el viernes");
  await expect(box).toHaveValue("Cena en casa el viernes");
  await page.getByRole("button", { name: "Crear invitación" }).click();
  await expect.poll(() => asked).toBe("Cena en casa el viernes");
});

for (const [what, status, text] of [["fails", 502, /No ha funcionado/], ["is used up", 429, /Prueba dentro de una hora/]] as const) {
  test(`when the assistant ${what}, there is a way on and the text is kept`, async ({ page }) => {
    await page.route("**/api/assistant", (r) => r.fulfill({ status, json: { error: "x" } }));
    await page.goto("/es");
    await page.getByRole("button", { name: "Crear invitación" }).click();
    await expect(page.getByText("¿Qué, cuándo y dónde?")).toBeVisible();
    await page.getByLabel("¿Qué quieres celebrar?").fill("Cena en casa el viernes");
    await page.getByRole("button", { name: "Crear invitación" }).click();
    await expect(page.getByText(text)).toBeVisible();
    await expect(page.getByLabel("¿Qué quieres celebrar?")).toHaveValue("Cena en casa el viernes");
    await page.getByRole("link", { name: "Empezar sin IA" }).click();
    await expect(page).toHaveURL(/\/new\?lang=es/);
    await expect(page.getByRole("link", { name: "Cena" })).toBeVisible();
  });
}

test("start without AI: occasion, then one tap on the style already chosen", async ({ page }) => {
  await page.goto("/es");
  await page.getByRole("link", { name: "Empezar sin IA" }).click();
  await expect(page.getByRole("heading", { name: "¿Qué quieres celebrar?" })).toBeVisible();
  await noSideScroll(page);
  await page.getByRole("link", { name: "Boda", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Elige un estilo" })).toBeVisible();
  await expect(page.locator("[aria-pressed=true]")).toHaveCount(1);
  await noSideScroll(page);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "¿Qué quieres celebrar?" })).toBeVisible();
  await page.goForward();
  await page.getByRole("button", { name: "Crear invitación" }).click();
  await page.waitForURL(/\/edit\//);
  const [d] = await drafts(page);
  expect(d.card).toMatchObject({ kind: "wedding", lang: "es" });
  expect(d.card.blocks.find((b) => b.type === "date")?.start, "no made-up date").toBe("");
  await expect(page.getByRole("button", { name: /^Fecha/ }).first()).toBeVisible();
});

test("the letter's language can be changed without being a step", async ({ page }) => {
  await page.goto("/new?kind=party");
  await page.getByRole("combobox", { name: "Idioma de la invitación" }).selectOption("fr");
  await page.getByRole("button", { name: "Crear invitación" }).click();
  await page.waitForURL(/\/edit\//);
  expect((await drafts(page))[0].card).toMatchObject({ kind: "party", lang: "fr" });
});

test("links into the wizard keep working", async ({ page }) => {
  await page.goto("/new?lang=de&style=deco&kind=wedding");
  await page.waitForURL(/\/edit\//);
  expect((await drafts(page))[0].card).toMatchObject({ lang: "de", style: "deco", kind: "wedding" });
  await page.goto("/new?lang=en&style=pocket");
  await page.getByRole("link", { name: "Cumpleaños" }).click();
  await page.waitForURL(/\/edit\//);
  expect((await drafts(page))[0].card).toMatchObject({ lang: "en", style: "pocket", kind: "birthday" });
  // an occasion page
  await page.goto("/for/birthday");
  await page.locator('main header a[href^="/new"]').click();
  await page.waitForURL(/\/edit\//);
  expect((await drafts(page))[0].card).toMatchObject({ kind: "birthday" });
});

test("someone who comes back finds their invitations", async ({ page }) => {
  await seed(page);
  await page.goto("/es");
  await page.getByRole("link", { name: /Tus invitaciones/ }).click();
  await page.getByRole("link", { name: /¡Cumplo 6 años!/ }).first().click();
  await expect(page).toHaveURL(/\/edit\/draft00001/);
});
