import { readFileSync } from "node:fs";
import { clipboard, drafts, expect, noSideScroll, panel, party, seed, test } from "./helpers";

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
  const link = await clipboard(page);
  expect(link).toContain(`?g=${guests[2].id}`);
  expect(await (await page.request.get(link)).text()).toContain("Hugo");
  // phones and emails stay here
  const stored = await page.request.get(`/api/card/${(await drafts(page))[0].publishedId}`, { headers: { "x-edit-key": (await drafts(page))[0].editKey as string } });
  expect(await stored.text()).not.toContain("hugo@example.com");
  await noSideScroll(page);
});

test("a link that takes a while to create is still copied with one tap", async ({ page }) => {
  const id = await seed(page);
  await page.route("**/api/publish", async (r) => { await new Promise((ok) => setTimeout(ok, 7000)); await r.continue(); }); // longer than a tap lasts
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  expect(await clipboard(page)).toMatch(new RegExp(`/c/${(await drafts(page))[0].publishedId}$`));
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
  await page.getByRole("button", { name: "Más", exact: true }).click();
  file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Una por invitado" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.zip$/);
  expect((await drafts(page))[0].publishedId).toBeUndefined();
});

test("the downloaded picture has its photos, and the round one is round", async ({ page }) => {
  const photo = (id: string, shape: string) => ({ id, type: "image", src: "/e2e-photo.jpg", shape });
  const card = party();
  card.blocks.unshift(photo("b-img1", "round") as never);
  card.blocks.push(photo("b-img2", "wide") as never);
  const id = await seed(page, { card });
  // a noisy red photo, that takes a moment to decode; nothing else on the letter is red
  const jpg = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 1600;
    const g = c.getContext("2d")!, d = g.createImageData(1600, 1600);
    for (let i = 0; i < d.data.length; i += 4) d.data.set([200 + Math.random() * 55, Math.random() * 60, Math.random() * 60, 255], i);
    g.putImageData(d, 0, 0);
    return c.toDataURL("image/jpeg", 0.8).split(",")[1];
  });
  await page.route("**/e2e-photo.jpg*", (r) => r.fulfill({ contentType: "image/jpeg", body: Buffer.from(jpg, "base64") }));
  await page.addInitScript(() => { const real = matchMedia; window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: false } as MediaQueryList) : real(q)); });
  await page.goto(`/edit/${id}/invite`);
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar imagen", exact: true }).click();
  const png = readFileSync(await (await file).path()).toString("base64");
  const red = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 400; c.height = Math.round((400 * img.naturalHeight) / img.naturalWidth);
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    // how much of its own box each photo fills: all of it, or pi/4 if it is a circle
    const fill = (from: number, to: number) => {
      let n = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (let y = from; y < to; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4;
        if (d[i] < 190 || d[i + 1] > 60 || d[i + 2] > 60) continue;
        n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return n / ((x1 - x0 + 1) * (y1 - y0 + 1));
    };
    const half = Math.round(c.height / 2);
    return { top: fill(0, half), bottom: fill(half, c.height) };
  }, png);
  expect(red.top, "the round photo").toBeGreaterThan(0.7);
  expect(red.top, "the round photo").toBeLessThan(0.85);
  expect(red.bottom, "the wide photo").toBeGreaterThan(0.95);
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

test("a letter that doesn't fit says what to take out, and goes once it does", async ({ page }) => {
  const card = party();
  const board = (n: number) => ({ id: `b-dress${n}`, type: "dress", text: "", board: Array.from({ length: 12 }, (_, i) => ({ kind: "image", value: `/api/file/p${n}x${i}.jpg` })) });
  const long = (n: number) => ({ id: `b-long${n}`, type: "text", text: "Había una vez. ".repeat(3300), align: "center", italic: false });
  const tell = async (blocks: object[], says: string | null) => {
    await page.goto("/llms.txt");
    await page.evaluate(([b]) => {
      const [d] = JSON.parse(localStorage.getItem("me:drafts")!);
      localStorage.setItem("me:drafts", JSON.stringify([{ ...d, card: { ...d.card, blocks: b } }]));
    }, [blocks]);
    await page.goto(`/edit/${id}/invite`);
    await panel(page).getByRole("button", { name: "Copiar enlace" }).first().click();
    if (says) await expect(panel(page).getByText(says)).toBeVisible();
    else await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
    return (await drafts(page))[0].publishedId;
  };
  const id = await seed(page, { card });
  expect(await tell([...card.blocks, ...Array.from({ length: 9 }, (_, n) => board(n))], "Máximo 100 imágenes. Quita alguna.")).toBeUndefined();
  expect(await tell([...card.blocks, ...Array.from({ length: 6 }, (_, n) => long(n))], "Esta carta es demasiado larga. Acórtala.")).toBeUndefined();
  await tell(card.blocks, null);
});
