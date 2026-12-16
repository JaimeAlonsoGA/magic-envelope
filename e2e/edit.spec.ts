import { drafts, expect, noSideScroll, openEnvelope, party, seed, test } from "./helpers";

test("edit by tapping, and undo it", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  const undo = page.getByRole("button", { name: "Deshacer" });
  await expect(undo).toHaveAttribute("aria-disabled", "true");
  await page.getByRole("button", { name: /^Título/ }).click();
  const field = page.getByRole("dialog").getByRole("textbox");
  await field.fill("Otro título");
  await expect(page.getByRole("heading", { name: "Otro título", level: 2 })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await undo.click();
  await expect(page.getByRole("heading", { name: "¡Cumplo 6 años!", level: 2 })).toBeVisible();
  // it survives going to "Invitar" and back
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Regalos" }).click();
  await page.getByRole("link", { name: "Invitar" }).click();
  await page.getByRole("link", { name: "Editar" }).click();
  await undo.click();
  expect((await drafts(page))[0].card.blocks.some((b) => b.type === "gift")).toBe(false);
});

test("what's missing goes straight to its field", async ({ page }) => {
  const id = await seed(page, { card: party({ date: { start: "" } }) });
  await page.goto(`/edit/${id}`);
  await page.getByRole("button", { name: "Añade la dirección" }).click();
  await expect(page.getByLabel(/Dirección/)).toBeFocused();
  await page.keyboard.type("Getafe, Madrid");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Añade la dirección" })).toHaveCount(0);
  await page.getByRole("button", { name: "Pon la fecha" }).click();
  await page.getByLabel("Día", { exact: true }).fill("2031-03-15");
  await page.getByLabel("Hora (opcional)").fill("17:30");
  await page.keyboard.press("Escape");
  expect((await drafts(page))[0].card.blocks.find((b) => b.type === "date")?.start).toBe("2031-03-15T17:30");
  await expect(page.getByText("Falta por completar")).toHaveCount(0);
});

test("an invite-page suggestion opens the field in the editor", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("link", { name: "Añade la dirección" }).click();
  await expect(page.getByLabel(/Dirección/)).toBeFocused();
});

test("the envelope has its own side of the switch", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sobre", exact: true })).toHaveAttribute("aria-pressed", "true");
  await noSideScroll(page);
  await page.getByRole("button", { name: /Remitente/ }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("Casa de Vera");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Dar la vuelta" }).click();
  await page.getByRole("button", { name: "Lacre", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Corona" }).click();
  await page.keyboard.press("Escape");
  const [d] = await drafts(page);
  expect(d.card).toMatchObject({ seal: "icon:crown" });
  expect(JSON.stringify(d.card)).toContain("Casa de Vera");
});

test("style first; colours, fonts and borders under more options", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  await page.getByRole("button", { name: "Estilo", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Estilo" });
  await expect(sheet.getByText("Acento")).toBeHidden();
  await sheet.getByRole("button", { name: "Pergamino" }).click();
  await sheet.getByText("Más opciones").click();
  await expect(sheet.getByText("Acento")).toBeVisible();
  expect((await drafts(page))[0].card).toMatchObject({ style: "parchment" });
});

test("view as guest plays the envelope and saves no reply", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo" }] });
  const sent: string[] = [];
  page.on("request", (r) => r.method() === "POST" && sent.push(r.url()));
  await page.goto(`/edit/${id}`);
  await page.getByRole("link", { name: "Ver como invitado" }).click();
  await page.waitForURL(/\/preview$/);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText(/Es una prueba/)).toBeVisible();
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
  await expect(page.getByText("Leo", { exact: true })).toBeVisible();
});

test("a link to a draft from another device says so", async ({ page }) => {
  await page.goto("/edit/nothere123");
  await expect(page.getByRole("heading", { name: "Esta invitación no está en este dispositivo." })).toBeVisible();
});
