import { readFileSync } from "node:fs";
import type { BrowserContext, Page } from "@playwright/test";
import { axe, clipboard, drafts, expect, noSideScroll, panel, party, seed, test } from "./helpers";

const box = (page: Page) => page.getByLabel("Nombre, o pega una lista");
const row = (page: Page, name: string) => page.locator(`[data-guest="${name}"]`);
/** Chats open here instead of leaving for WhatsApp. */
const chats = (context: BrowserContext) => context.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "chat" }));

test("send on WhatsApp: the invitation is written, and nobody has to be listed", async ({ page, context }) => {
  const id = await seed(page);
  await chats(context);
  await page.goto(`/edit/${id}/invite`);
  await axe(page);
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Enviar por WhatsApp" }).click();
  const chat = await popup;
  await chat.waitForURL(/whatsapp\.com|wa\.me/);
  const d = (await drafts(page))[0], text = new URL(chat.url()).searchParams.get("text")!;
  expect(text).toContain(`/c/${d.publishedId}`);
  expect(text).not.toContain(d.editKey as string);
  await noSideScroll(page);
});

test("the code for the phone holds the public link and never the key to edit", async ({ page }) => {
  await page.addInitScript(() => { const real = matchMedia; window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: false } as MediaQueryList) : real(q)); });
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await expect(page.locator("[data-phone-code]")).toHaveCount(0);
  expect((await drafts(page))[0].publishedId, "looking publishes nothing").toBeUndefined();
  await page.getByRole("button", { name: "Desde el móvil" }).click();
  const code = page.locator("[data-phone-code]");
  await expect(code).toBeVisible();
  const d = (await drafts(page))[0], link = (await code.getAttribute("data-phone-code"))!;
  expect(link).toMatch(/^https:\/\/wa\.me\/\?text=/);
  expect(decodeURIComponent(link)).toContain(`/c/${d.publishedId}`);
  expect(decodeURIComponent(link)).not.toContain(d.editKey as string);
  expect(await page.locator("main, body").first().innerHTML()).not.toContain(d.editKey as string);
  await noSideScroll(page);
});

test("one box takes names, emails and phones, however they come, and asks only about what it can't read", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await box(page).fill("Leo, Martina");
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 personas añadidas.")).toBeVisible();
  await expect(box(page)).toBeFocused();
  // pasted from a spreadsheet: straight in
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "Nombre\tEmail\tTeléfono\nHugo\thugo@example.com\t\nLucía\t\t+34 600 000 002\n\t\t600 000 003\nleo\tleo@example.com\t\nnora@@example\t\t");
    document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText("3 personas añadidas. 1 ya estaba.")).toBeVisible();
  await expect(page.getByText(/Esto no lo entendemos/)).toBeVisible();
  await expect(box(page)).toHaveValue("nora@@example");
  const d = (await drafts(page))[0];
  expect(d.guests).toMatchObject([{ name: "Leo", email: "leo@example.com" }, { name: "Martina" }, { name: "Hugo", email: "hugo@example.com" }, { name: "Lucía", phone: "+34600000002" }, { name: "", phone: "+34600000003" }]);
  expect(d.publishedId, "adding guests must not publish").toBeUndefined();
  await axe(page);
  await noSideScroll(page);
  await page.getByRole("status").getByRole("button", { name: "Deshacer" }).click();
  expect((await drafts(page))[0].guests!.map((g) => g.name)).toEqual(["Leo", "Martina"]);
});

test("only a name: copy their link, or add how to reach them", async ({ page }) => {
  // without a share sheet, as on most computers
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  const id = await seed(page, { guests: [{ id: "hug001", name: "Hugo" }] });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace · Hugo" }).click();
  await expect(row(page, "Hugo").getByText("Enlace copiado")).toBeVisible();
  const link = await clipboard(page);
  expect(link).toContain("?g=hug001");
  expect(await (await page.request.get(link)).text()).toContain("Hugo");
  const id2 = await seed(page, { guests: [{ id: "eva001", name: "Eva" }] });
  await page.goto(`/edit/${id2}/invite`);
  await page.getByRole("button", { name: "Añadir teléfono o email" }).click();
  await expect(row(page, "Eva").getByLabel("Teléfono o email")).toBeFocused();
  await page.keyboard.type("+34600000009");
  await expect(page.getByRole("button", { name: "Escribir a 1 por WhatsApp" })).toBeVisible();
});

test("phones, one after another: the next is one tap away, and it's kept after a reload", async ({ page, context }) => {
  const id = await seed(page, { guests: [["leo001", "Leo"], ["luc001", "Lucía"], ["pac001", "Paco"]].map(([g, name], i) => ({ id: g, name, phone: `+3460000000${i}` })) });
  await chats(context);
  await page.goto(`/edit/${id}/invite`);
  const opens = async (button: string, guest: string) => {
    const popup = context.waitForEvent("page");
    await page.getByRole("button", { name: button }).click();
    const chat = await popup;
    await chat.waitForURL(/whatsapp\.com|wa\.me/);
    expect(decodeURIComponent(chat.url())).toContain(`?g=${guest}`);
    await chat.close();
  };
  await opens("Escribir a 3 por WhatsApp", "leo001");
  await expect(row(page, "Leo").getByText("Chat abierto")).toBeVisible(); // what happened, never "received"
  await expect(page.getByText("2 de 3")).toBeVisible();
  await page.reload();
  await expect(page.getByText("2 de 3")).toBeVisible();
  await axe(page);
  await noSideScroll(page);
  await page.getByRole("button", { name: "Saltar" }).click();
  await expect(page.getByText("3 de 3")).toBeVisible();
  await opens("Escribir a Paco", "pac001");
  // the one skipped is still to do
  await expect(page.getByRole("button", { name: "Escribir a 1 por WhatsApp" })).toBeVisible();
  await expect(row(page, "Lucía").getByText("Chat abierto")).toHaveCount(0);
});

test("the same people as another time: one tap, new links, and nothing before it", async ({ page }) => {
  const id = await seed(page);
  const old = { id: "draft00002", updatedAt: 1, card: party({ heading: { text: "Cena de verano" } }), guests: [{ id: "leo001", name: "Leo", phone: "+34600000001" }, { id: "mar001", name: "Martina" }], sent: { leo001: 1 } };
  await page.evaluate((o) => localStorage.setItem("me:drafts", JSON.stringify([...JSON.parse(localStorage.getItem("me:drafts")!), o])), old);
  await page.goto(`/edit/${id}/invite`);
  const list = page.getByRole("button", { name: /Cena de verano/ });
  await expect(list).toBeVisible();
  const mine = async () => (await drafts(page)).find((d) => d.id === id)!;
  expect((await mine()).guests ?? []).toEqual([]);
  await list.click();
  await expect(row(page, "Leo")).toBeVisible();
  const d = await mine();
  expect(d.guests).toMatchObject([{ name: "Leo", phone: "+34600000001" }, { name: "Martina" }]);
  expect(d.guests![0].id).not.toBe("leo001");
  await expect(row(page, "Leo").getByText("Chat abierto")).toHaveCount(0);
});

test("by keyboard alone: add someone, reach their options, and remove them", async ({ page, browserName }) => {
  const id = await seed(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/edit/${id}/invite`);
  await box(page).focus();
  await page.keyboard.type("Leo +34600000001");
  await page.keyboard.press("Enter");
  // Safari only tabs to buttons with Option held
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  const reach = async (name: string | RegExp) => {
    const to = page.getByRole("button", { name });
    for (let i = 0; i < 25; i++) { if (await to.evaluate((e) => e === document.activeElement)) return; await page.keyboard.press(tab); }
    throw new Error(`can't reach ${name}`);
  };
  await reach("Escribir a 1 por WhatsApp");
  await reach("Opciones de Leo");
  await page.keyboard.press("Enter");
  await reach("Quitar");
  await page.keyboard.press("Enter");
  await expect(row(page, "Leo")).toHaveCount(0);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getTiming().duration) > 50).length), "nothing moves").toBe(0);
});

test("what was sent before this version still counts as sent", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo", phone: "+34600000001" }], sent: { leo001: Date.now() } });
  await page.goto(`/edit/${id}/invite`);
  await expect(row(page, "Leo").getByText("Enviada")).toBeVisible();
  await expect(page.getByRole("button", { name: /Escribir a 1/ })).toHaveCount(0);
});

test("a link that takes a while to create is still copied with one tap", async ({ page }) => {
  const id = await seed(page);
  await page.route("**/api/publish", async (r) => { await new Promise((ok) => setTimeout(ok, 7000)); await r.continue(); }); // longer than a tap lasts
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  expect(await clipboard(page)).toMatch(new RegExp(`/c/${(await drafts(page))[0].publishedId}$`));
});

test("a guest's own button opens their chat with the invitation written, and marks it", async ({ page, context }) => {
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo", phone: "+34600000001" }] });
  await context.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "chat" }));
  await page.goto(`/edit/${id}/invite`);
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Enviar por WhatsApp · Leo" }).click();
  const chat = await popup;
  await chat.waitForURL(/whatsapp\.com|wa\.me/);
  expect(decodeURIComponent(chat.url())).toContain(`/c/${(await drafts(page))[0].publishedId}?g=leo001`);
  await expect(page.locator("[data-guest=Leo]").getByText("Chat abierto")).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Guarda tus invitaciones" })).toBeVisible(); // it went out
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
