import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { axe, drafts, expect, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";

/** Answering a letter with another, and who opened it. `page` is the host; `guest()` is somebody else's browser. */
const ana = { id: "ana001", name: "Ana" }, leo = { id: "leo001", name: "Leo" };
const letter = (more: object[] = []) => ({
  v: 1, lang: "es", kind: "letter", style: "botanical", seal: "icon:heart", sealShape: "round",
  blocks: [{ id: "b-head", type: "heading", text: "Querida Ana", size: "xl", italic: false }, { id: "b-text", type: "text", text: "Cuéntame cómo estás.", align: "left", italic: false }, { id: "b-sign", type: "signature", text: "Vera" }, ...more, { id: "b-reply", type: "reply" }],
});
async function guest(page: Page, more: object = {}): Promise<{ context: BrowserContext; page: Page }> {
  const { viewport, isMobile, hasTouch, locale, timezoneId, baseURL } = test.info().project.use;
  const n = () => Math.floor(Math.random() * 250) + 1;
  const context = await page.context().browser()!.newContext({ viewport, isMobile, hasTouch, locale, timezoneId, baseURL, extraHTTPHeaders: { "x-forwarded-for": `10.${n()}.${n()}.${n()}` }, ...more });
  await context.route((u) => u.hostname !== "localhost", (r) => r.abort());
  return { context, page: await context.newPage() };
}
/** The host's device, with the published letter. */
async function hosted(page: Page, card: object = letter(), guests = [ana, leo]) {
  const { id, key } = await publish(page, card, guests);
  await seed(page, { card, publishedId: id, editKey: key, guests, publishedAt: Date.now() });
  return { id, key };
}
const opened = (page: Page) => page.waitForResponse((r) => r.url().includes("/api/opened"));
const dialog = (page: Page) => page.getByRole("dialog");
const paper = (page: Page) => dialog(page).getByRole("textbox", { name: "Tu carta" });
async function sealAndSend(page: Page) {
  await dialog(page).getByRole("button", { name: "Cerrar el sobre" }).click();
  await expect(page.locator("[data-envelope=closed]")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(page).getByRole("status").getByText("Enviada.")).toBeVisible();
}
/** A letter written back shows its closed back at once: one tap. */
async function openBack(page: Page) {
  await page.getByRole("button", { name: /abrir/i }).first().click();
  await expect(page.locator("main.reveal > [inert]")).toHaveCount(0);
}
const once = () => test.skip(test.info().project.name !== "1280", "doesn't depend on the width");

test("a guest answers with a letter, the host opens it and answers, and the guest reads it", async ({ page }) => {
  const { id } = await hosted(page);
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  await axe(g);
  await g.getByRole("button", { name: "Responder" }).click();
  await expect(paper(g)).toBeFocused(); // pen in hand
  await expect(dialog(g).getByRole("textbox", { name: "Tu nombre" })).toHaveValue("Ana");
  await expect(dialog(g).locator("[data-paper=botanical]")).toBeVisible();
  await dialog(g).getByRole("button", { name: "Cerrar el sobre" }).click();
  await expect(dialog(g).getByText("Escribe algo primero.")).toBeVisible();
  await paper(g).fill("Querida Vera:\n\nMuy bien. <b>¿Y tú?</b> https://example.com/x");
  await axe(g);
  await noSideScroll(g);
  // the paper is the letter's own: nothing to pick while writing
  await expect(dialog(g).getByRole("button", { name: "Cambiar el papel" })).toHaveCount(0);
  await dialog(g).getByRole("button", { name: "Cerrar el sobre" }).click();
  await expect(g.locator("[data-envelope=closed]")).toBeVisible();
  // once it's closed, the envelope in one tap: the letter's own unless another is picked
  const covers = dialog(g).getByRole("radiogroup", { name: "Sobre" });
  await expect(covers.getByRole("radio", { name: "Como vino" })).toHaveAttribute("aria-checked", "true");
  await covers.getByRole("radio", { name: "Noche" }).click();
  await expect(covers.getByRole("radio", { name: "Noche" })).toHaveAttribute("aria-checked", "true");
  await expect(g.locator("[data-closure-still]")).toBeVisible();
  await axe(g);
  await dialog(g).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(g).getByRole("status").getByText("Enviada.")).toBeVisible();
  await expect(dialog(g).getByRole("link", { name: "Escribir una carta mía" })).toBeVisible();
  await expect(dialog(g).getByText(/en este navegador/)).toHaveCount(0);
  await expect(dialog(g).getByRole("link", { name: /Avisar/ })).toHaveCount(0); // the letter doesn't answer on a chat
  await axe(g);
  // they can leave where to hear back
  await dialog(g).getByRole("textbox", { name: "Tu email" }).fill("ana.e2e@example.com");
  await dialog(g).getByRole("button", { name: "Avísame si responde" }).click();
  await expect(dialog(g).getByText("Te avisaremos.")).toBeVisible();
  const file = g.waitForEvent("download");
  await dialog(g).getByRole("button", { name: "Descargar" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.jpg$/);
  await dialog(g).getByRole("button", { name: "Listo" }).click();
  await expect(g.getByText("Has respondido.")).toBeVisible();

  // the host sees it where they look first: the editor
  await page.goto("/edit/draft00001");
  await expect(page.getByRole("link", { name: "1 carta nueva" })).toBeVisible();
  await page.goto("/edit/draft00001/invite");
  await expect(page.locator("[data-guest=Ana]").getByText("Te ha escrito")).toBeVisible();
  const envelope = page.getByRole("link", { name: /Abrir la carta de Ana/ });
  await expect(envelope).toContainText("Nueva");
  await axe(page);
  await noSideScroll(page);
  await envelope.click();
  await openBack(page);
  // what they wrote is words: no tags, no links
  await expect(page.locator(".print-card")).toContainText("<b>¿Y tú?</b> https://example.com/x");
  await expect(page.locator(".print-card a, .print-card b, .print-card img")).toHaveCount(0);
  await axe(page);
  await page.getByRole("button", { name: "Responder" }).click();
  await paper(page).fill("Voy en abril.");
  await sealAndSend(page);
  await dialog(page).getByRole("button", { name: "Listo" }).click();
  await expect(page.getByRole("button", { name: /Tu carta/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Responder" })).toHaveCount(0); // their turn
  await page.getByRole("link", { name: "Invitados" }).click();
  await expect(page.getByRole("link", { name: /Abrir la carta de Ana/ })).toContainText("Has respondido");

  await g.reload();
  await openEnvelope(g);
  await expect(g.getByText("Vera te ha respondido.")).toBeVisible();
  await g.getByRole("link", { name: "Abrirla" }).click();
  await openBack(g);
  await expect(g.locator(".print-card")).toContainText("Voy en abril.");
  await axe(g);
  await noSideScroll(g);
  await g.getByRole("button", { name: /Tu carta/ }).click();
  await openBack(g);
  await expect(g.locator(".print-card")).toContainText("Querida Vera:");
  await context.close();
});

test("nothing typed is lost: closing the tab, going back, or failing to send", async ({ page }) => {
  const { id } = await publish(page, letter(), [ana]);
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  await g.getByRole("button", { name: "Responder" }).click();
  await paper(g).fill("A medias");
  await g.close();
  const again = await context.newPage();
  await again.goto(`/c/${id}?g=ana001`);
  await openEnvelope(again);
  await again.getByRole("button", { name: "Seguir escribiendo" }).click();
  await expect(paper(again)).toHaveValue("A medias");
  await paper(again).fill("A medias, y más");
  await again.goBack(); // a phone's back button leaves the writing, not the letter
  await expect(dialog(again)).toHaveCount(0);
  await expect(again.locator(".print-card")).toBeVisible();
  await again.getByRole("button", { name: "Seguir escribiendo" }).click();
  await again.route("**/api/reply", (r) => r.abort());
  await dialog(again).getByRole("button", { name: "Cerrar el sobre" }).click();
  await dialog(again).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(again).getByText(/No ha llegado/)).toBeVisible();
  await again.unroute("**/api/reply");
  await dialog(again).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(again).getByRole("status").getByText("Enviada.")).toBeVisible();
  await context.close();
});

test("with the keyboard only, and without motion", async ({ page }) => {
  once();
  const { id } = await publish(page, letter(), [ana]);
  const { page: g, context } = await guest(page, { reducedMotion: "reduce" });
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  const reply = g.getByRole("button", { name: "Responder" });
  await reply.focus();
  await g.keyboard.press("Enter");
  await expect(paper(g)).toBeFocused();
  await g.keyboard.type("Con el teclado");
  await g.keyboard.press("Escape");
  await expect(dialog(g)).toHaveCount(0);
  await g.getByRole("button", { name: "Seguir escribiendo" }).focus();
  await g.keyboard.press("Enter");
  await expect(paper(g)).toHaveValue("Con el teclado");
  await dialog(g).getByRole("button", { name: "Cerrar el sobre" }).focus();
  await g.keyboard.press("Enter");
  await expect(g.locator("[data-envelope=closed]")).toBeVisible();
  const send = dialog(g).getByRole("button", { name: "Enviar" });
  await send.focus();
  await g.keyboard.press("Enter");
  await expect(g.locator("[data-writer=sent] [role=status]")).toBeFocused();
  const moving = await g.evaluate(() => document.getAnimations().some((a) => JSON.stringify((a.effect as KeyframeEffect).getKeyframes()).includes("translateY(-110dvh)")));
  expect(moving).toBe(false);
  await context.close();
});

test("a forwarded link shows nothing of the first reply, and the second goes apart", async ({ page }) => {
  once();
  const { id } = await hosted(page);
  const write = async (g: Page, text: string, name: string) => {
    await g.goto(`/c/${id}?g=ana001`);
    await openEnvelope(g);
    await expect(g.getByRole("button", { name: "Responder" })).toBeVisible();
    await expect(g.getByText(/respondido/)).toHaveCount(0);
    await g.getByRole("button", { name: "Responder" }).click();
    await paper(g).fill(text);
    await dialog(g).getByRole("textbox", { name: "Tu nombre" }).fill(name);
    await sealAndSend(g);
  };
  const a = await guest(page), b = await guest(page);
  await write(a.page, "Soy Ana", "Ana");
  await write(b.page, "Soy otra persona", "Bea");
  await b.page.goto(`/c/${id}/answer?g=ana001`);
  await openBack(b.page);
  await expect(b.page.locator(".print-card")).toContainText("Soy otra persona");
  await page.goto("/edit/draft00001/invite");
  await expect(page.locator("[data-letter]")).toHaveCount(2);
  await page.getByRole("link", { name: /Abrir la carta de Bea/ }).click();
  await openBack(page);
  await expect(page.getByText("Con el enlace de Ana")).toBeVisible();
  await a.context.close(); await b.context.close();
});

test("the host stops a link, lets it again, reports and deletes", async ({ page }) => {
  once();
  const { id } = await hosted(page);
  const r = await page.request.post("/api/reply", { headers: { origin: new URL(test.info().project.use.baseURL!).origin }, data: { id, g: "ana001", token: "t".repeat(40), n: 0, text: "Hola", name: "Ana" } });
  expect(r.status()).toBe(204);
  await page.goto("/edit/draft00001/invite");
  await page.getByRole("link", { name: /Abrir la carta de Ana/ }).click();
  await openBack(page);
  await page.getByRole("button", { name: "Más", exact: true }).click();
  await page.getByRole("button", { name: "No recibir más cartas de este enlace" }).click();
  await expect(page.getByText("Ya no llegan cartas ni notas con el enlace de Ana.")).toBeVisible();
  await page.getByRole("button", { name: "Denunciar" }).click();
  await expect(page.getByText("Gracias. Lo miraremos.")).toBeVisible();
  await axe(page);
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  await expect(g.getByRole("button", { name: "Responder" })).toHaveCount(0);
  // the same browser, without the part of the address that says whose link it is
  await g.goto(`/c/${id}?g=leo001`);
  await openEnvelope(g);
  await g.goto(`/c/${id}`);
  await openEnvelope(g);
  await g.getByRole("button", { name: "Responder" }).click();
  await paper(g).fill("Otra vez yo");
  await dialog(g).getByRole("textbox", { name: "Tu nombre" }).fill("Ana");
  await dialog(g).getByRole("button", { name: "Cerrar el sobre" }).click();
  await dialog(g).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(g).getByText("Ahora no recibe cartas por aquí. La tuya sigue aquí.")).toBeVisible();
  await g.goto(`/c/${id}?g=ana001`);
  await page.getByRole("button", { name: "Borrar" }).click();
  await page.getByRole("button", { name: /Toca otra vez/ }).click();
  await page.waitForURL(/\/invite$/);
  await expect(page.locator("[data-letter]")).toHaveCount(0);
  await page.getByRole("button", { name: "Permitirlas otra vez" }).click();
  await expect(page.getByText(/Ya no llegan/)).toHaveCount(0);
  await g.reload();
  await openEnvelope(g);
  await expect(g.getByRole("button", { name: "Responder" })).toBeVisible();
  await context.close();
});

test("opened: only when the envelope is opened, beside a name or as a count, and answering says more", async ({ page }) => {
  const { id } = await hosted(page);
  const { page: g, context } = await guest(page);
  const told: string[] = [];
  g.on("request", (r) => { if (r.url().includes("/api/opened")) told.push(r.postData() ?? ""); });
  await g.goto(`/c/${id}?g=leo001`);
  await g.waitForLoadState("networkidle");
  expect(told).toEqual([]); // loading says nothing
  const sent = opened(g);
  await openEnvelope(g);
  expect((await sent).status()).toBe(204);
  expect(JSON.parse(told[0])).toEqual({ id, g: "leo001" }); // and nothing more than that
  await g.reload();
  await openEnvelope(g);
  expect(told).toHaveLength(1);
  const shared = opened(g);
  await g.goto(`/c/${id}`);
  await openEnvelope(g);
  await shared;
  // the host's own look at the link
  const mine: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/opened")) mine.push(r.url()); });
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await page.goto("/edit/draft00001/invite");
  await expect(page.locator("[data-guest=Leo]").getByText("Abierta", { exact: true })).toBeVisible();
  await expect(page.locator("[data-guest=Ana]").getByText("Abierta", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Abierta una vez con el enlace para todos")).toBeVisible();
  expect(mine).toEqual([]);
  await g.goto(`/c/${id}?g=leo001`);
  await openEnvelope(g);
  await g.getByRole("button", { name: "Responder" }).click();
  await paper(g).fill("Hola");
  await sealAndSend(g);
  await page.reload();
  await expect(page.locator("[data-guest=Leo]").getByText("Te ha escrito")).toBeVisible();
  await expect(page.locator("[data-guest=Leo]").getByText("Abierta", { exact: true })).toHaveCount(0);
  await context.close();
});

test("the preview tries it all and sends nothing", async ({ page }) => {
  once();
  await hosted(page);
  const out: string[] = [];
  page.on("request", (r) => { if (/api\/(reply|opened|rsvp)/.test(r.url())) out.push(r.url()); });
  await page.goto("/edit/draft00001/preview");
  await openEnvelope(page);
  await page.getByRole("button", { name: "Responder" }).first().click();
  await paper(page).fill("Prueba");
  await dialog(page).getByRole("textbox", { name: "Tu nombre" }).fill("Yo");
  await dialog(page).getByRole("button", { name: "Cerrar el sobre" }).click();
  await dialog(page).getByRole("button", { name: "Enviar" }).click();
  await expect(dialog(page).getByText("Vista previa: no se ha enviado nada.")).toBeVisible();
  expect(out).toEqual([]);
});

test("beside an answer, an optional note; the host sees it there", async ({ page }) => {
  const { id } = await hosted(page, party());
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  await expect(g.locator("[data-reply]")).toHaveCount(0);
  await expect(g.getByRole("button", { name: "Añadir una nota" })).toHaveCount(0);
  await g.getByRole("button", { name: "Allí estaré" }).click();
  await g.getByRole("button", { name: "Añadir una nota" }).click();
  await g.getByLabel("Tu nota").fill("Sin frutos secos, <i>por favor</i>");
  await axe(g);
  await g.getByRole("button", { name: "Enviar la nota" }).click();
  await expect(g.getByText("Sin frutos secos, <i>por favor</i>")).toBeVisible();
  await page.goto("/edit/draft00001/invite");
  await expect(page.locator("[data-guest=Ana] [data-note]")).toHaveText("Sin frutos secos, <i>por favor</i>");
  await axe(page);
  await noSideScroll(page);
  await context.close();
});

test("a new letter can be answered without setting anything; a party keeps its RSVP; it can be removed", async ({ page }) => {
  await page.goto("/new?kind=letter&lang=es");
  await page.getByRole("button", { name: /^Crear/ }).click();
  await page.waitForURL(/\/edit\//);
  const types = async () => (await drafts(page)).at(0)?.card.blocks.map((b) => b.type) ?? [];
  await expect.poll(types).toContain("reply");
  await page.locator("[aria-labelledby*='-kind']").filter({ has: page.locator("[data-reply]") }).click();
  await expect(panel(page).getByText("Quien la lea puede responder con una carta. Solo la ves tú.")).toBeVisible();
  await axe(page);
  await panel(page).getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect.poll(types).not.toContain("reply");
  // and it comes back from Add, among what suits a letter
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await panel(page).locator("[data-group=suggested]").getByRole("button", { name: "Responder" }).click();
  await expect.poll(types).toContain("reply");
});

test("a letter published before doesn't change by itself", async ({ page }) => {
  once();
  const card = letter(); card.blocks = card.blocks.filter((b) => (b as { type?: string }).type !== "reply");
  const { id } = await hosted(page, card);
  await page.goto("/edit/draft00001/invite");
  await expect(page.getByRole("heading", { name: "¿A quién invitas?" })).toBeVisible();
  expect((await drafts(page))[0].card.blocks.some((b) => b.type === "reply")).toBe(false);
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}`);
  await openEnvelope(g);
  await expect(g.getByRole("button", { name: "Responder" })).toHaveCount(0);
  await context.close();
});

test("the link in the email opens the letter where it is, and tells nothing where it isn't", async ({ page }) => {
  once();
  const { id } = await hosted(page);
  await page.goto(`/e/${id}`);
  await page.waitForURL(/\/edit\/draft00001\/invite$/);
  const { page: g, context } = await guest(page);
  await g.goto(`/e/${id}`);
  await expect(g.getByText("Entra para abrirla.")).toBeVisible();
  await expect(g.getByText("Querida Ana")).toHaveCount(0);
  await axe(g);
  await context.close();
});

test("in the dark, the host's side reads well too", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const { id } = await hosted(page);
  await page.request.post("/api/reply", { headers: { origin: new URL(test.info().project.use.baseURL!).origin }, data: { id, g: "ana001", token: "t".repeat(40), n: 0, text: "Hola", name: "Ana" } });
  await page.goto("/edit/draft00001/invite");
  await expect(page.locator("[data-letter]")).toHaveCount(1);
  await axe(page);
  await page.locator("[data-letter]").click();
  await openBack(page);
  await axe(page);
  await page.getByRole("button", { name: "Responder" }).click();
  await axe(page);
});

test("without accounts' secret nothing is taken, and nothing is offered", async ({ page }) => {
  once();
  const base = new URL(test.info().project.use.baseURL!), other = `http://localhost:${Number(base.port) + 1}`;
  const r = await page.request.post(`${other}/api/publish`, { data: { card: letter(), guests: [] } });
  const { id } = await r.json();
  await page.goto(`${other}/c/${id}`);
  await openEnvelope(page);
  await expect(page.getByRole("button", { name: "Responder" })).toHaveCount(0);
  expect((await page.request.post(`${other}/api/reply`, { headers: { origin: other }, data: { id, token: "t".repeat(40), n: 0, text: "Hola", name: "Ana" } })).status()).toBe(409);
});

test("going back to writing opens the envelope again: the closing, played forwards", async ({ page }) => {
  const { id } = await hosted(page);
  await page.goto(`/c/${id}?g=ana001`);
  await openEnvelope(page);
  await page.getByRole("button", { name: "Responder" }).click();
  await paper(page).fill("Casi");
  await dialog(page).getByRole("button", { name: "Cerrar el sobre" }).click();
  await expect(page.locator("[data-envelope=closed]")).toBeVisible();
  await dialog(page).getByRole("button", { name: "Seguir escribiendo" }).click();
  await expect(page.locator("[data-envelope=opening]")).toBeVisible(); // the letter comes out first
  await expect(paper(page)).toHaveValue("Casi");
  await expect(paper(page)).toBeFocused();
});

test("the host's answer reaches the guest: an email with a key that opens it on another device, and a chat link", async ({ page }) => {
  const mail = `ana.${Date.now()}@example.com`;
  const card = letter([{ id: "b-rsvp", type: "rsvp", collect: true, channel: "whatsapp", contacts: { whatsapp: "+34611111111", sms: "", email: "" }, interactive: true }]);
  const { id } = await hosted(page, card, [{ ...ana, email: mail, phone: "+34600000000" }, leo] as (typeof ana)[]);
  const { page: g, context } = await guest(page);
  await g.goto(`/c/${id}?g=ana001`);
  await openEnvelope(g);
  await g.getByRole("button", { name: "Responder" }).click();
  await paper(g).fill("Hola, Vera");
  await sealAndSend(g);
  // the letter answers on WhatsApp: the guest can tell its owner there, with a link that opens it
  await expect(dialog(g).getByRole("link", { name: "Avisar a Vera" })).toHaveAttribute("href", /^https:\/\/wa\.me\/34611111111\?text=.*answer%23k%3Dr/);
  await context.close();

  await page.goto("/es");
  const badge = page.getByRole("link", { name: "1 carta nueva" });
  await badge.click();
  await expect(page).toHaveURL(/\/edit\/draft00001\/reply\/r[0-9a-f]{20}$/);
  await openBack(page);
  await page.getByRole("button", { name: "Responder" }).click();
  await paper(page).fill("¡Ven cuando quieras!");
  await sealAndSend(page);
  await expect(dialog(page).getByText("Ana recibirá un email.")).toBeVisible();
  await expect(dialog(page).getByRole("link", { name: "Avisar a Ana" })).toHaveAttribute("href", /^https:\/\/wa\.me\/34600000000\?text=.*answer%23k%3Dr/);
  await axe(page);
  await noSideScroll(page);
  await dialog(page).getByRole("button", { name: "Listo" }).click();
  await page.goto("/es");
  await expect(page.getByRole("link", { name: "1 carta nueva" })).toHaveCount(0);

  // another device: only the email
  const box = path.join(process.cwd(), ".data", "outbox");
  const sent = readdirSync(box).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(box, f), "utf8")) as { to: string; text: string; subject: string }).find((m) => m.to === mail);
  expect(sent?.subject).toBe("Te han contestado");
  const link = /https?:\/\/[^\s]*\/answer#k=[\w.-]+/.exec(sent!.text)![0];
  const { page: other, context: elsewhere } = await guest(page);
  await other.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await expect(other).toHaveURL(new RegExp(`/c/${id}/answer$`)); // the key leaves the address at once
  await openBack(other);
  await expect(other.locator(".print-card")).toContainText("¡Ven cuando quieras!");
  await other.getByRole("button", { name: "Responder" }).click();
  await paper(other).fill("¡Allí estaré!");
  await sealAndSend(other);
  await elsewhere.close();
});
