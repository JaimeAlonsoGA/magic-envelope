import { drafts, expect, isWide, noSideScroll, openEnvelope, panel, party, seed, test } from "./helpers";

test("edit by tapping, and undo it", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  const undo = page.getByRole("button", { name: "Deshacer" });
  await expect(undo).toHaveAttribute("aria-disabled", "true");
  await page.locator("[aria-labelledby^=b-head]").click();
  const field = panel(page).getByRole("textbox");
  await field.fill("Otro título");
  await expect(page.getByRole("heading", { name: "Otro título", level: 2 })).toBeVisible();
  await page.keyboard.press("Escape");
  if (!isWide(page)) await expect(panel(page)).toHaveCount(0);
  await undo.click();
  await expect(page.getByRole("heading", { name: "¡Cumplo 6 años!", level: 2 })).toBeVisible();
  // it survives going to "Invitar" and back
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await panel(page).getByRole("group", { name: "Sugerencias" }).getByRole("button", { name: "Regalos" }).click();
  await page.getByRole("link", { name: "Invitar" }).click();
  await page.getByRole("link", { name: "Editar" }).click();
  await undo.click();
  expect((await drafts(page))[0].card.blocks.some((b) => b.type === "gift")).toBe(false);
});

const GROUPS: [string, string[]][] = [
  ["Qué decir", ["Título", "Texto", "Firma", "Separador"]],
  ["Cuándo y dónde", ["Fecha", "Lugar", "Cuenta atrás", "Programa"]],
  ["Invitados", ["Confirmación", "Responder", "Vestimenta", "Regalos"]],
  ["Imágenes y más", ["Imagen", "Vídeo", "Música", "Sorpresa"]],
  ["Enlaces", ["Enlace", "QR"]],
];

for (const [kind, first] of [
  ["letter", ["Firma", "Responder", "Imagen", "Música"]],
  ["event", ["Fecha", "Lugar", "Programa", "Enlace"]],
  ["launch", ["Firma", "Cuenta atrás", "Imagen", "Enlace"]],
  ["party", ["Fecha", "Lugar", "Vestimenta", "Imagen"]],
] as const) test(`what to add, ${kind}: four that suit it, then everything, always in the same order`, async ({ page }) => {
  const card = party({ heading: { text: "Hola" } });
  const id = await seed(page, { card: { ...card, kind, blocks: card.blocks.filter((b) => b.type === "heading" || b.type === "text") } });
  await page.goto(`/edit/${id}`);
  const open = () => page.getByRole("button", { name: "Añadir", exact: true }).click();
  const names = (group: string) => panel(page).getByRole("group", { name: group, exact: true }).getByRole("button").locator("> span:last-child").allTextContents(); // not what the picture shows
  await open();
  await expect(panel(page).getByRole("group")).toHaveCount(1);
  expect(await names("Sugerencias")).toEqual(first);
  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  for (const [group, blocks] of GROUPS) expect(await names(group)).toEqual(blocks);
  // in columns: every name on one line, every picture under the one above
  const boxes = await panel(page).locator("[data-group] button").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.height)]; }));
  expect([2, 4]).toContain(new Set(boxes.map(([x]) => x)).size);
  expect(new Set(boxes.map(([, h]) => h)).size).toBe(1);
  await noSideScroll(page);

  // with the keyboard, and it shows where it landed: in sight, marked, above whatever covers the screen
  await panel(page).getByRole("group", { name: "Invitados" }).getByRole("button", { name: "Vestimenta" }).focus();
  await page.keyboard.press("Enter");
  const added = page.locator("[aria-labelledby$='-body'][aria-pressed=true]");
  await expect(added).toContainText("Vestimenta");
  await expect(panel(page)).toHaveAccessibleName("Vestimenta");
  await expect.poll(async () => {
    const [a, b] = [await added.boundingBox(), await panel(page).boundingBox()];
    return a!.y >= 0 && a!.y + a!.height <= (isWide(page) ? page.viewportSize()!.height : b!.y);
  }).toBe(true);
  await page.keyboard.press("Escape");

  // what's on it isn't suggested again, and More stays as it was left
  if (kind === "party") {
    await open();
    await expect(panel(page).getByRole("group")).toHaveCount(6); // suggestions and the five groups, More still open
    expect(await names("Sugerencias")).toEqual(["Fecha", "Lugar", "Imagen", "Música"]);
  }
});

test("what's missing goes straight to its field", async ({ page }) => {
  const id = await seed(page, { card: party({ date: { start: "" } }) });
  await page.goto(`/edit/${id}`);
  // marked on the invitation itself, right where it goes
  await page.locator("[data-todo]", { hasText: "Dirección" }).click();
  await expect(panel(page).getByLabel("Dirección")).toBeFocused();
  await page.keyboard.type("Getafe, Madrid");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-todo]")).toHaveCount(0);
  await page.getByRole("button", { name: /^Fecha/ }).first().click();
  await page.getByLabel("Día", { exact: true }).fill("2031-03-15");
  await page.getByLabel("Hora").fill("17:30");
  await page.keyboard.press("Escape");
  expect((await drafts(page))[0].card.blocks.find((b) => b.type === "date")?.start).toBe("2031-03-15T17:30");
  await expect(page.getByText("Pendiente")).toHaveCount(0);
});

test("while inviting, what's missing is still one tap away", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await (isWide(page) ? page.locator("[data-todo]") : panel(page).getByRole("button", { name: "Dirección" })).click();
  await expect(page).toHaveURL(`/edit/${id}`);
  await expect(panel(page).getByLabel("Dirección")).toBeFocused();
});

test("every missing detail is marked on the invitation, and an image isn't one of them", async ({ page }) => {
  const card = party({ heading: { text: "Cumple de [nombre]" }, date: { start: "2020-03-15T17:00" }, text: { text: "" }, rsvp: { contacts: { whatsapp: "12", sms: "", email: "" } } });
  card.blocks.unshift({ id: "b-img", type: "image", src: "", shape: "wide" } as never);
  const id = await seed(page, { card });
  await page.goto(`/edit/${id}`);
  for (const what of ["[nombre]", "Fecha pasada", "Dirección", "Revisa tu contacto"]) await expect(page.locator("[data-todo]", { hasText: what })).toBeVisible();
  await expect(page.getByRole("button", { name: "Texto Texto" })).toBeVisible(); // an empty block is its own mark
  await page.locator("[data-todo]", { hasText: "contacto" }).click();
  await expect(panel(page).getByLabel("Número de WhatsApp")).toBeFocused();
  if (!isWide(page)) await expect(page.getByRole("region", { name: "Pendiente" }).getByText("Imagen")).toHaveCount(0);
});

test("side by side: nothing covers the invitation, and switching keeps the place, the selection and undo", async ({ page }) => {
  test.skip(!isWide(page));
  const card = party();
  for (let i = 0; i < 8; i++) card.blocks.splice(2, 0, { id: `b-more${i}`, type: "text", text: `Párrafo ${i}`, align: "center", italic: false } as never);
  const id = await seed(page, { card, guests: [{ id: "leo001", name: "Leo" }, { id: "mar001", name: "Martina" }] });
  await page.goto(`/edit/${id}`);
  const apart = async () => {
    const [a, b] = [await page.locator("main").boundingBox(), await panel(page).boundingBox()];
    expect(a!.x + a!.width, "the panel starts where the invitation's space ends").toBeLessThanOrEqual(b!.x);
    expect(b!.x + b!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await noSideScroll(page);
  };
  const tool = (name: string) => panel(page).getByRole("navigation").getByRole("button", { name });
  await expect(tool("Estilo")).toHaveAttribute("aria-pressed", "true");
  await apart();
  await tool("Añadir").click();
  await expect(panel(page)).toHaveAccessibleName("Añadir");
  await apart();
  await page.locator("[aria-labelledby^=b-sign]").click();
  await panel(page).getByRole("textbox").fill("Ana");
  await apart();
  await page.waitForTimeout(600); // the smooth scroll to the block
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(0);

  await page.getByRole("link", { name: "Invitar" }).click();
  await expect(page).toHaveURL(`/edit/${id}/invite`);
  await expect(panel(page)).toBeFocused(); // and so its name is read out
  await expect(panel(page)).toHaveAccessibleName("Invitar");
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await apart();
  // a guest chosen: the envelope is theirs
  await panel(page).getByRole("button", { name: "Ver la de Martina" }).click();
  await expect(page.locator("main").getByText("Martina")).toBeVisible();

  // Tab walks out of the panel: nothing holds it
  await panel(page).getByRole("button", { name: "Más", exact: true }).focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("[data-panel]"))).toBe(false);

  await page.goBack();
  await expect(page).toHaveURL(`/edit/${id}`);
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThanOrEqual(2);
  await expect(page.locator("[aria-labelledby^=b-sign]")).toHaveAttribute("aria-pressed", "true");
  await expect(panel(page).getByRole("textbox")).toHaveValue("Ana");
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(panel(page).getByRole("textbox")).toHaveValue("Vera");
  // Escape steps out, back to what was tapped
  await panel(page).getByRole("textbox").focus();
  await page.keyboard.press("Escape");
  await expect(tool("Estilo")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[aria-labelledby^=b-sign]")).toBeFocused();
});

test("on a phone, going to invite and back returns to the same place", async ({ page }) => {
  test.skip(isWide(page));
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo" }] });
  await page.goto(`/edit/${id}`);
  // once the invitation is there to scroll
  await expect.poll(() => page.evaluate(() => { scrollTo(0, 250); return scrollY; })).toBe(250);
  await page.getByRole("link", { name: "Invitar" }).click();
  await expect(panel(page)).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await noSideScroll(page);
  await page.goBack();
  await expect(page.getByRole("link", { name: "Invitar" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(250);
});

test("the envelope is edited the same way", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) {
    await page.getByRole("button", { name: "Sobre", exact: true }).click();
    await expect(page.getByRole("button", { name: "Sobre", exact: true })).toHaveAttribute("aria-pressed", "true");
  }
  await noSideScroll(page);
  await page.getByRole("button", { name: /Remitente/ }).click();
  await panel(page).getByRole("textbox").fill("Casa de Vera");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Girar" }).click();
  await page.locator("main").getByRole("button", { name: "Cierre", exact: true }).first().click();
  await panel(page).getByRole("button", { name: "Letras", exact: true }).click();
  await page.keyboard.press("Escape");
  const [d] = await drafts(page);
  expect(d.card).toMatchObject({ closure: { type: "sticker", art: { type: "text", text: "V" } } });
  expect(JSON.stringify(d.card)).toContain("Casa de Vera");
});

test("style first; colours, fonts and borders under More", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  await page.getByRole("button", { name: "Estilo", exact: true }).click();
  const sheet = page.locator("[data-panel][aria-label=Estilo]");
  await expect(sheet.getByText("Acento")).toBeHidden();
  await sheet.getByRole("button", { name: "Más estilos" }).click();
  await sheet.getByRole("button", { name: "Pergamino" }).click();
  await sheet.getByRole("button", { name: "Más", exact: true }).click();
  await expect(sheet.getByText("Acento")).toBeVisible();
  expect((await drafts(page))[0].card).toMatchObject({ style: "parchment" });
});

test("view as guest plays the envelope and saves no reply", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo" }] });
  const sent: string[] = [];
  page.on("request", (r) => r.method() === "POST" && sent.push(r.url()));
  await page.goto(`/edit/${id}`);
  await page.getByRole("link", { name: "Vista previa" }).click();
  await page.waitForURL(/\/preview$/);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText(/no se guarda nada/)).toBeVisible();
  expect(sent.filter((u) => /rsvp|publish/.test(u))).toEqual([]);
});

test("a draft from before this version opens, and its old settings are honoured", async ({ page }) => {
  const id = await seed(page, {
    view: "image", previewGuest: "leo001", guests: [{ id: "leo001", name: "Leo", phone: "+34600000001" }],
    card: party({ date: { interactive: false }, rsvp: { collect: undefined } }),
  });
  await page.goto(`/edit/${id}`);
  await expect(page.getByRole("heading", { name: "¡Cumplo 6 años!", level: 2 })).toBeVisible();
  await expect(page.getByText("Añadir al calendario")).toHaveCount(0); // its buttons were off
  await expect(page.getByText("¿Vienes?")).toBeVisible(); // replies work without a contact now
  await page.getByRole("link", { name: "Invitar" }).click();
  await expect(page.locator("[data-guest=Leo]")).toBeVisible();
});

test("a link to a draft from another device says so", async ({ page }) => {
  await page.goto("/edit/nothere123");
  await expect(page.getByRole("heading", { name: "Esta invitación no está en este dispositivo." })).toBeVisible();
});
