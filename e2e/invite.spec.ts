import { readFileSync } from "node:fs";
import { drafts, expect, noSideScroll, panel, party, seed, test } from "./helpers";

test("add guests one by one and from a list, and copy their links", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await page.getByLabel("Nombre del invitado").fill("Leo, Martina");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Pegar lista" }).click();
  await page.getByLabel(/Un invitado por línea/).fill("Hugo, hugo@example.com\nLucía +34 600 000 002\nPaco 600 123 456\n+34 600 000 003");
  await page.getByRole("button", { name: "Añadir lista" }).click();
  await expect(page.getByText(/sin nombre no se ha añadido/)).toBeVisible();
  const guests = (await drafts(page))[0].guests!;
  expect(guests.map((g) => g.name)).toEqual(["Leo", "Martina", "Hugo", "Lucía", "Paco"]);
  expect(guests[3]).toMatchObject({ phone: "+34600000002" });
  await expect(page.locator("[data-guest=Paco]").getByText(/prefijo/)).toBeVisible();
  expect((await drafts(page))[0].publishedId, "adding guests must not publish").toBeUndefined();
  await noSideScroll(page);

  await page.getByRole("button", { name: "Opciones de Hugo" }).click();
  await page.locator("[data-guest=Hugo]").getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.locator("[data-guest=Hugo]").getByText("Copiado")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain(`?g=${guests[2].id}`);
  expect(await (await page.request.get(link)).text()).toContain("Hugo");
  // phones and emails stay here
  const stored = await page.request.get(`/api/card/${(await drafts(page))[0].publishedId}`, { headers: { "x-edit-key": (await drafts(page))[0].editKey as string } });
  expect(await stored.text()).not.toContain("hugo@example.com");
  await noSideScroll(page);
});

test("sending opens the guest's chat with the invitation written, and marks it", async ({ page, context }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo", phone: "+34600000001" }] });
  await context.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "chat" }));
  await page.goto(`/edit/${id}/invite`);
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Enviar por WhatsApp · Leo" }).click();
  const chat = await popup;
  await chat.waitForURL(/whatsapp\.com|wa\.me/);
  expect(decodeURIComponent(chat.url())).toContain(`/c/${(await drafts(page))[0].publishedId}?g=leo001`);
  await expect(page.locator("[data-guest=Leo]").getByText("Enviada")).toBeVisible();
});

test("if the browser needs a new tap, the link is ready for it", async ({ page }) => {
  const id = await seed(page);
  await page.addInitScript(() => {
    // a phone with a share sheet that refuses the first, late, call
    let calls = 0;
    const real = matchMedia;
    window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: true } as MediaQueryList) : real(q));
    Object.defineProperty(navigator, "share", { value: async () => { if (!calls++) throw new DOMException("late", "NotAllowedError"); } });
  });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Compartir enlace" }).click();
  await expect(page.getByText("Enlace listo.")).toBeVisible();
  await page.getByRole("status").getByRole("button", { name: "Compartir enlace" }).click();
  await expect(page.getByText("Enlace listo.")).toHaveCount(0);
  await expect(page.getByText(/¿Qué tal\?/)).toBeVisible();
});

test("later edits: it says guests don't see them yet, and one tap updates", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  await expect(page.getByText("Nadie la ve hasta que la envíes.")).toHaveCount(0);
  await page.getByRole("link", { name: "Editar" }).click();
  await page.locator("[aria-labelledby^=b-head]").click();
  await panel(page).getByRole("textbox").fill("Cambio de planes");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Tus invitados aún no ven esto.")).toBeVisible();
  await page.getByRole("button", { name: "Deshacer" }).click(); // undone: nothing to update
  await expect(page.getByText("Tus invitados aún no ven esto.")).toHaveCount(0);
  await page.locator("[aria-labelledby^=b-head]").click();
  await panel(page).getByRole("textbox").fill("Cambio de planes");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByText("Actualizada")).toBeVisible();
  const html = await (await page.request.get(`/c/${(await drafts(page))[0].publishedId}`)).text();
  expect(html).toContain("Cambio de planes");
});

test("offline and server failures are said, and leave nothing half done", async ({ page, context }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await page.route("**/api/publish", (r) => r.fulfill({ status: 500 }));
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText(/No hemos podido crear el enlace/)).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText(/No tienes conexión/)).toBeVisible();
  expect((await drafts(page))[0].publishedId).toBeUndefined();
});

test("downloading gives a picture and publishes nothing", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo" }, { id: "mar001", name: "Martina" }] });
  // a computer, where a download is a file (a phone gets its share sheet)
  await page.addInitScript(() => { const real = matchMedia; window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: false } as MediaQueryList) : real(q)); });
  await page.goto(`/edit/${id}/invite`);
  let file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar imagen", exact: true }).click();
  const png = readFileSync(await (await file).path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.length).toBeGreaterThan(20_000);
  await page.getByText("Más", { exact: true }).click();
  file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Una por invitado" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.zip$/);
  expect((await drafts(page))[0].publishedId).toBeUndefined();
});

test("a QR to this invitation needs its link: it says so, and creates it", async ({ page }) => {
  const card = party();
  card.blocks.push({ id: "b-qr", type: "qr", data: "" } as never);
  const id = await seed(page, { card });
  await page.addInitScript(() => { const real = matchMedia; window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: false } as MediaQueryList) : real(q)); });
  await page.goto(`/edit/${id}/invite`);
  await expect(page.getByText(/Lleva un QR/)).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar imagen", exact: true }).click();
  await file;
  expect((await drafts(page))[0].publishedId).toBeTruthy();
});

test("removing a guest can be undone", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo" }, { id: "mar001", name: "Martina" }] });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Opciones de Leo" }).click();
  await page.getByRole("button", { name: "Quitar" }).click();
  await expect(page.locator("[data-guest=Leo]")).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Deshacer" }).click();
  expect((await drafts(page))[0].guests!.map((g) => g.name)).toEqual(["Leo", "Martina"]);
});
