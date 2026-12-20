import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { axe, drafts, expect, isWide, noSideScroll, panel, party, seed, test } from "./helpers";

/** Saving to an email. The server under test has an embedded Postgres; the one a port above has no database. */
const DATA = path.join(process.cwd(), ".data"), OUTBOX = path.join(DATA, "outbox");
const mails = (to: string) => readdirSync(OUTBOX).filter((f) => f.endsWith(".json")).flatMap((f) => { try { return [JSON.parse(readFileSync(path.join(OUTBOX, f), "utf8")) as { to: string; subject: string; at: number }]; } catch { return []; } }).filter((m) => m.to === to).sort((a, b) => a.at - b.at);
const someone = (who: string) => `${who}-${Math.random().toString(36).slice(2, 10)}@example.com`;
const codeFor = (to: string) => /\d{6}/.exec(mails(to).at(-1)!.subject)![0];
const once = () => test.skip(test.info().project.name !== "1280", "doesn't depend on the width");
const from = (page: Page) => ({ origin: new URL(test.info().project.use.baseURL!).origin, "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`, ...(page ? {} : {}) });

const api = async (page: Page, method: string, url: string, data?: object, headers: Record<string, string> = {}) =>
  page.request.fetch(url, { method, headers: { ...from(page), ...headers }, ...(data ? { data } : {}) });
/** In, without going through the screen. The browser has the cookie, but the app doesn't know yet. */
async function enter(page: Page, email: string) {
  expect((await api(page, "POST", "/api/account/code", { email, lang: "es" })).status()).toBe(204);
  const r = await api(page, "POST", "/api/account/session", { email, code: codeFor(email) });
  expect(r.ok()).toBe(true);
}
const letterOf = (title = "Cena", more: object = {}) => ({ card: party({ heading: { text: title } }), updatedAt: Date.now(), ...more });
const put = (page: Page, id: string, letter: object, { base = 0, key = "" } = {}) => api(page, "PUT", `/api/account/letters/${id}`, { base, letter, key });
const pull = async (page: Page, known = {}) => (await (await api(page, "POST", "/api/account/sync", { known })).json()) as { letters: { id: string; v: number; card: { blocks: { text?: string }[] }; guests?: { name: string; email?: string }[] }[]; gone: string[] };
const newId = () => `l${Math.random().toString(36).slice(2, 12)}`;

const entry = (page: Page) => page.getByRole("button", { name: "Entrar", exact: true });
/** Gets in from the home. */
async function signInAtHome(page: Page, email: string) {
  await page.goto("/es");
  await entry(page).click();
  await page.getByRole("dialog").getByLabel("Tu email").fill(email);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog").getByLabel("Código de 6 cifras")).toBeFocused();
  await page.getByRole("dialog").getByLabel("Código de 6 cifras").fill(codeFor(email));
}
const saved = (page: Page) => expect.poll(async () => (await drafts(page)).every((d) => (d.saved as { v: number } | undefined)?.v), { timeout: 15_000 }).toBe(true);
/** The first device of somebody who has just confirmed their email: it leaves the one code of this half minute for the second. */
async function settle(page: Page, email: string) {
  await api(page, "POST", "/api/email/code", { email, lang: "es" });
  expect((await page.request.post("/api/email/confirm", { data: { email, code: codeFor(email) } })).ok()).toBe(true);
  expect((await api(page, "POST", "/api/account/session", { email })).ok()).toBe(true);
  const { tag } = (await (await api(page, "GET", "/api/account")).json()) as { tag: string };
  await page.evaluate((me) => localStorage.setItem("me:account", JSON.stringify(me)), { tag, email });
  await page.goto("/es");
  await page.getByRole("button", { name: /^Guardar \d/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Guardar \d/ }).click();
  await saved(page);
}
/** Another device of the same size. */
async function device(page: Page): Promise<{ context: BrowserContext; page: Page }> {
  const { viewport, isMobile, hasTouch, locale, timezoneId, baseURL } = test.info().project.use;
  const context = await page.context().browser()!.newContext({ viewport, isMobile, hasTouch, locale, timezoneId, baseURL, extraHTTPHeaders: { "x-forwarded-for": from(page)["x-forwarded-for"] } });
  await context.route((u) => u.hostname !== "localhost", (r) => r.abort());
  return { context, page: await context.newPage() };
}
const guests = [{ id: "leo001", name: "Leo", email: "leo-guest@example.com", phone: "+34600111222" }, { id: "ana001", name: "Ana" }];
const title = (page: Page, text: string) => expect(page.locator("[aria-labelledby^=b-head]")).toContainText(text);
async function retitle(page: Page, text: string) {
  await page.locator("[aria-labelledby^=b-head]").click();
  await panel(page).getByRole("textbox").fill(text);
  await page.keyboard.press("Escape");
}

/* ───────────── The way in ───────────── */

test("nothing asks for an account until the invitation is out; then one offer, a code, and it's everywhere", async ({ page }) => {
  const id = await seed(page, { guests }), email = someone("vera");
  await page.goto(`/edit/${id}`);
  await expect(page.locator(".print-card").first()).toBeVisible();
  await expect(page.getByText("Guarda tus invitaciones")).toHaveCount(0);
  await page.goto(`/edit/${id}/invite`);
  await expect(page.getByText("Guarda tus invitaciones")).toHaveCount(0);
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  const offer = page.getByRole("complementary", { name: "Guarda tus invitaciones" });
  await expect(offer).toBeVisible();
  await expect(offer.getByRole("checkbox", { name: /¡Cumplo 6 años!.*2 invitados/ })).toBeChecked();
  await expect(offer.getByRole("link", { name: "Privacidad" })).toHaveAttribute("href", "/es/privacidad");
  await axe(page);
  await noSideScroll(page);
  await offer.getByLabel("Tu email").fill("vera@example");
  await page.keyboard.press("Enter");
  await expect(offer.getByText(/Escribe un email completo/)).toBeVisible();
  await offer.getByLabel("Tu email").fill(email);
  await page.keyboard.press("Enter");
  const code = offer.getByLabel("Código de 6 cifras");
  await expect(code).toBeFocused();
  const right = codeFor(email);
  await code.fill(right === "111111" ? "222222" : "111111");
  await expect(offer.getByText("Ese no es el código.")).toBeVisible();
  await axe(page);
  await code.fill(right);
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  await axe(page);
  await noSideScroll(page);

  const other = await device(page);
  test.setTimeout(120_000);
  await page.waitForTimeout(30_000); // between one code and the next
  await signInAtHome(other.page, email);
  await expect(other.page.getByRole("dialog").getByText("Todo está guardado.")).toBeVisible();
  await axe(other.page);
  await other.page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect.poll(() => drafts(other.page)).toHaveLength(1);
  const [there] = await drafts(other.page);
  expect(there.guests).toEqual(guests);
  expect(there.publishedId).toBe((await drafts(page))[0].publishedId);
  expect(there.editKey, "the key is never handed out").toBeUndefined();
  // a reply shows on both, and the second device can change the letter without a key
  expect((await page.request.post("/api/rsvp", { data: { id: there.publishedId, g: "leo001", answer: "yes" } })).status()).toBe(204);
  await other.page.goto(`/edit/${there.id}/invite`);
  await expect(other.page.locator("[data-guest=Leo]").getByText("Viene")).toBeVisible();
  await other.page.goto(`/edit/${there.id}`);
  await retitle(other.page, "Ahora en el parque");
  await other.page.getByRole("button", { name: "Actualizar" }).click();
  await expect(other.page.getByText("Actualizada")).toBeVisible();
  expect(await (await page.request.get(`/c/${there.publishedId}`)).text()).toContain("Ahora en el parque");
  await page.goto(`/edit/${id}`);
  await title(page, "Ahora en el parque");
  await other.context.close();
});

test("they've just confirmed that email to send: one tap, no second code", async ({ page }) => {
  const id = await seed(page), email = someone("vera"), hugo = someone("hugo");
  await page.goto(`/edit/${id}/invite`);
  await page.getByLabel("Nombre, o pega una lista").fill(`Hugo, ${hugo}`);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Enviar 1 email" }).click();
  await page.getByLabel("Tu email").fill(email);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Código de 6 cifras")).toBeFocused();
  await page.getByLabel("Código de 6 cifras").fill(codeFor(email));
  const tap = page.getByRole("button", { name: `Guardar en ${email}` });
  await expect(tap).toBeVisible();
  expect((await page.context().cookies()).some((c) => c.name.endsWith("me-session")), "nothing is saved before they say so").toBe(false);
  await axe(page);
  await noSideScroll(page);
  await tap.click();
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  expect(mails(email)).toHaveLength(1);

  // on another browser the same confirmation only opens what is new: what's already saved takes its own code
  const other = await device(page);
  await api(other.page, "POST", "/api/email/code", { email, lang: "es" });
  // (half a minute has to pass between codes, so this one may be refused: without it there's no tap at all)
  expect((await api(other.page, "POST", "/api/account/session", { email })).status()).toBe(409);
  await other.context.close();
});

test("closed once, it doesn't come back; the way in stays on the home", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  const offer = page.getByRole("complementary", { name: "Guarda tus invitaciones" });
  await offer.getByRole("button", { name: "Ahora no" }).click();
  await expect(offer).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByText(/¿Qué tal\?/)).toBeVisible();
  await expect(offer).toHaveCount(0);
  await page.goto("/es");
  await expect(entry(page)).toBeVisible();
  await axe(page);
  await noSideScroll(page);
});

test("with the keyboard alone: in, out, and focus goes back where it was", async ({ page }) => {
  await page.goto("/es");
  await entry(page).focus();
  await page.keyboard.press("Enter");
  const box = page.getByRole("dialog");
  await expect(box).toBeVisible();
  await box.getByLabel("Tu email").focus();
  await page.keyboard.type(someone("vera"));
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(entry(page)).toBeFocused();
});

test("a passkey: offered once inside, and next time it opens without an email", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can pretend to have one");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await seed(page);
  await signInAtHome(page, someone("vera"));
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Guardar 1" }).click();
  await box.getByRole("button", { name: "Añadir una llave de acceso" }).click();
  await expect(box.getByText("Llave añadida.")).toBeVisible();
  await expect(box.getByText(/Llave del/)).toBeVisible();
  await axe(page);
  await saved(page);
  await box.getByRole("button", { name: "Cerrar sesión" }).click();
  await axe(page);
  await box.getByRole("button", { name: "Cerrar sesión y borrarlas de aquí" }).click();
  await expect(box).toHaveCount(0);
  expect(await drafts(page)).toEqual([]);
  await entry(page).click();
  await box.getByRole("button", { name: "Usar una llave de acceso" }).click();
  await expect(box.getByText("Tu cuenta")).toBeVisible();
  await expect.poll(() => drafts(page)).toHaveLength(1);
  await box.getByRole("button", { name: /^Quitar/ }).click();
  await expect(box.getByText(/Llave del/)).toHaveCount(0);
});

/* ───────────── A shared computer ───────────── */

test("a shared computer: each saves only what they say is theirs, and can clear it when they go", async ({ page }) => {
  const vera = someone("vera"), hugo = someone("hugo");
  await seed(page, { guests });
  await page.evaluate((c) => localStorage.setItem("me:drafts", JSON.stringify([...JSON.parse(localStorage.getItem("me:drafts")!), { id: "draft00002", updatedAt: 1, card: c }])), party({ heading: { text: "Lo de Hugo" } }));
  await signInAtHome(page, vera);
  const box = page.getByRole("dialog");
  await expect(box.getByText("Guarda solo lo que sea tuyo.")).toBeVisible();
  await box.getByRole("checkbox", { name: "Lo de Hugo" }).uncheck();
  await axe(page);
  await box.getByRole("button", { name: "Guardar 1" }).click();
  await expect(box.getByText("1 invitación está solo en este dispositivo.")).toBeVisible();
  await expect(box.getByText("Todo está guardado.")).toBeVisible();
  expect((await pull(page)).letters.map((l) => l.card.blocks[0].text)).toEqual(["¡Cumplo 6 años!"]);
  await box.getByRole("button", { name: "Cerrar sesión" }).click();
  await box.getByRole("button", { name: "Cerrar sesión y borrarlas de aquí" }).click();
  await expect(box).toHaveCount(0);
  expect((await drafts(page)).map((d) => d.id)).toEqual(["draft00002"]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain("leo-guest@");

  // Hugo, after Vera left hers behind, isn't offered them
  await signInAtHome(page, hugo);
  await box.getByRole("button", { name: "Guardar 1" }).click();
  await expect(box.getByText("Todo está guardado.")).toBeVisible();
  expect((await pull(page)).letters).toHaveLength(1);
});

test("letters left behind on purpose aren't offered to the next person", async ({ page }) => {
  once();
  await seed(page);
  await signInAtHome(page, someone("vera"));
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Guardar 1" }).click();
  await saved(page);
  await box.getByRole("button", { name: "Cerrar sesión" }).click();
  await box.getByRole("button", { name: "Cerrar sesión y dejarlas aquí" }).click();
  await expect(box).toHaveCount(0);
  expect(await drafts(page)).toHaveLength(1);
  await signInAtHome(page, someone("hugo"));
  await expect(box.getByText("Todo está guardado.")).toBeVisible();
  await expect(box.getByRole("checkbox", { name: /Cumplo/ })).toHaveCount(0);
  expect((await pull(page)).letters).toEqual([]);
});

/* ───────────── Two devices ───────────── */

/** Two devices of the same person, with the same letter on both. */
async function pair(page: Page) {
  const email = someone("vera");
  await seed(page, { guests: [guests[0]] });
  await settle(page, email);
  const other = await device(page);
  await signInAtHome(other.page, email);
  await expect.poll(() => drafts(other.page)).toHaveLength(1);
  return { email, ...other, second: other.page };
}

test("two devices change the same words: both versions stay, and each is told", async ({ page }) => {
  const { context, second } = await pair(page);
  await page.goto("/edit/draft00001");
  await second.goto("/edit/draft00001");
  await title(second, "¡Cumplo 6 años!");
  await context.setOffline(true);
  await retitle(second, "La versión del móvil");
  await retitle(page, "La versión del portátil");
  await saved(page);
  await expect.poll(async () => (await pull(page)).letters[0].card.blocks[0].text).toBe("La versión del portátil");
  await context.setOffline(false);
  // whoever was writing keeps their words on screen
  await expect(second.getByText(/Aquí tienes lo que escribiste, como copia/)).toBeVisible({ timeout: 15_000 });
  await title(second, "La versión del móvil");
  await axe(second);
  await noSideScroll(second);
  await saved(second);
  expect((await pull(page)).letters.map((l) => l.card.blocks[0].text).sort()).toEqual(["La versión del móvil", "La versión del portátil"]);
  await second.getByRole("link", { name: "Ver la otra" }).click();
  await title(second, "La versión del portátil");
  await second.getByRole("button", { name: "Entendido" }).click();
  await expect(second.getByText(/cambió en otro dispositivo/)).toHaveCount(0);
  await second.goto("/es");
  await expect(second.getByText("Copia", { exact: true })).toBeVisible();
  await context.close();
});

test("offline edits are kept and go up later; guests added on both devices end up together", async ({ page }) => {
  once();
  const { context, second } = await pair(page);
  await second.goto("/edit/draft00001/invite");
  await context.setOffline(true);
  await second.getByLabel("Nombre, o pega una lista").fill("Nora");
  await second.keyboard.press("Enter");
  await page.goto("/edit/draft00001/invite");
  await page.getByLabel("Nombre, o pega una lista").fill("Hugo");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await pull(page)).letters[0].guests?.length).toBe(2);
  await context.setOffline(false);
  await expect.poll(async () => (await pull(page)).letters[0].guests?.map((g) => g.name).sort(), { timeout: 15_000 }).toEqual(["Hugo", "Leo", "Nora"]);
  expect((await pull(page)).letters).toHaveLength(1);
  // and so do your people, on the account and on both devices
  const people = async (p: Page) => (await p.evaluate(() => JSON.parse(localStorage.getItem("me:people") ?? "{}").people ?? []) as { name: string }[]).map((x) => x.name).sort();
  await expect.poll(async () => ((await (await api(page, "GET", "/api/account/people")).json()).book.people as { name: string }[]).map((x) => x.name).sort(), { timeout: 15_000 }).toEqual(expect.arrayContaining(["Hugo", "Nora"]));
  await page.reload();
  await expect.poll(() => people(page), { timeout: 15_000 }).toEqual(expect.arrayContaining(["Hugo", "Nora"]));
  await expect(page.getByRole("button", { name: "Añadir Nora" })).toHaveCount(0); // she's on this letter already
  await context.close();
});

test("deleted on one device: it goes from the other, unless something was written there", async ({ page }) => {
  once();
  const { context, second } = await pair(page);
  await second.goto("/edit/draft00001");
  await title(second, "¡Cumplo 6 años!");
  await context.setOffline(true);
  await retitle(second, "Esto lo escribí yo");
  await api(page, "DELETE", "/api/account/letters/draft00001");
  // this one had written nothing new
  await page.goto("/es");
  await expect.poll(() => drafts(page), { timeout: 15_000 }).toEqual([]);
  await context.setOffline(false);
  await expect.poll(async () => (await pull(page)).letters.map((l) => l.card.blocks[0].text), { timeout: 15_000 }).toEqual(["Esto lo escribí yo"]);
  await title(second, "Esto lo escribí yo");
  await context.close();
});

/* ───────────── What others can't do ───────────── */

test("one person never reaches another's letters, guests or lists", async ({ page }) => {
  once();
  const b = await device(page), id = newId();
  await enter(page, someone("vera"));
  await enter(b.page, someone("hugo"));
  const pub = (await (await page.request.post("/api/publish", { data: { card: party(), guests } })).json()) as { id: string; key: string };
  expect((await put(page, id, letterOf("Privada", { guests, publishedId: pub.id }), { key: pub.key })).status()).toBe(200);
  // by its id, whatever version they claim
  expect((await pull(b.page, { [id]: 1 })).gone).toEqual([id]);
  expect((await pull(b.page)).letters).toEqual([]);
  expect((await put(b.page, id, letterOf("Robada"), { base: 1 })).status()).toBe(409);
  expect(await (await put(b.page, id, letterOf("Robada"), { base: 1 })).json()).toEqual({ error: "gone" });
  await api(b.page, "DELETE", `/api/account/letters/${id}`);
  expect((await api(b.page, "POST", `/api/account/letters/${id}/lock`)).status()).toBe(404);
  // claiming its link, without its key, with a wrong one, and even with the right one: it has an owner
  for (const key of ["", "x".repeat(32), pub.key]) expect(await (await put(b.page, newId(), letterOf("Robada", { publishedId: pub.id }), { key })).json()).toEqual({ error: "other" });
  // the app's own routes: replies, changing, deleting, emails
  expect((await b.page.request.get(`/api/card/${pub.id}`)).status()).toBe(403);
  expect((await api(b.page, "DELETE", `/api/card/${pub.id}`)).status()).toBe(403);
  expect((await b.page.request.get(`/api/email?id=${pub.id}`)).status()).toBe(403);
  expect((await api(b.page, "POST", "/api/publish", { id: pub.id, key: "", card: party(), guests: [] })).ok()).toBe(false);
  const [mine] = (await pull(page)).letters;
  expect(mine.card.blocks[0].text).toBe("Privada");
  expect(mine.guests).toEqual(guests);
  // and the owner, only with the session
  expect((await page.request.get(`/api/card/${pub.id}`)).ok()).toBe(true);
  // a letter that names somebody else's picture doesn't take it away when it's deleted
  await b.context.close();
});

test("a picture in somebody else's letter survives deleting mine", async ({ page }) => {
  once();
  const b = await device(page), id = newId(), other = newId();
  await enter(page, someone("vera"));
  await enter(b.page, someone("hugo"));
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const up = await page.request.post("/api/upload", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: png } } });
  const { url, src } = (await up.json()) as { url?: string; src?: string }, at = (src ?? url)!;
  const card = { ...party(), blocks: [{ id: "b-img", type: "image", src: at, alt: "" }] };
  expect((await put(page, id, { card, updatedAt: 1 })).status(), "saved with its picture").toBe(200);
  expect((await put(b.page, other, { card, updatedAt: 1 })).status()).toBe(200);
  await api(b.page, "DELETE", `/api/account/letters/${other}`);
  expect((await page.request.get(at)).status()).toBe(200);
  await api(page, "DELETE", `/api/account/letters/${id}`);
  expect((await page.request.get(at)).status()).toBe(404);
  await b.context.close();
});

test("the session: a stolen copy dies when they sign out, and no script or other site can use it", async ({ page }) => {
  once();
  const email = someone("vera"), thief = await device(page);
  await enter(page, email);
  const [c] = (await page.context().cookies()).filter((x) => x.name.endsWith("me-session"));
  expect(c).toMatchObject({ httpOnly: true, sameSite: "Strict", path: "/" });
  await page.goto("/es");
  expect(await page.evaluate(() => document.cookie)).not.toContain("me-session");
  await thief.context.addCookies([c]);
  expect((await api(thief.page, "GET", "/api/account")).status()).toBe(200);
  // another site, or a request that doesn't say where it comes from
  for (const headers of [{ origin: "https://evil.example" }, { origin: "null" }, { "sec-fetch-site": "cross-site" }, { "sec-fetch-site": "same-site" }]) expect((await api(page, "DELETE", "/api/account", undefined, headers as never)).status()).toBe(403);
  expect((await page.request.delete("/api/account")).status()).toBe(403);
  // as a plain form would send it
  expect((await page.request.fetch("/api/account/sync", { method: "POST", headers: { ...from(page), "content-type": "text/plain" }, data: JSON.stringify({ known: {} }) })).status()).toBe(400);
  expect((await api(page, "DELETE", "/api/account/session")).status()).toBe(204);
  for (const who of [thief.page]) {
    expect((await api(who, "GET", "/api/account")).status()).toBe(401);
    expect((await api(who, "POST", "/api/account/sync", { known: {} })).status()).toBe(401);
  }
  // everywhere at once
  await thief.context.clearCookies();
  await page.waitForTimeout(0);
  await thief.context.close();
});

test("a code opens only what it was asked for, once, and says nothing about who has an account", async ({ page }) => {
  once();
  const email = someone("vera"), other = await device(page);
  await api(page, "POST", "/api/email/code", { email, lang: "es" });
  const toSend = codeFor(email);
  expect((await api(page, "POST", "/api/account/session", { email, code: toSend })).status(), "a code to send doesn't open an account").toBe(403);
  const asked = await api(page, "POST", "/api/account/code", { email, lang: "es" });
  const toEnter = codeFor(email);
  expect((await page.request.post("/api/email/confirm", { data: { email, code: toEnter } })).ok(), "nor the reverse").toBe(false);
  expect((await api(page, "POST", "/api/account/session", { email, code: toEnter })).status()).toBe(200);
  expect((await api(other.page, "POST", "/api/account/session", { email, code: toEnter })).status(), "once").toBe(403);
  // somebody with an account and somebody without get the same answers
  const stranger = someone("nobody");
  const unknown = await api(other.page, "POST", "/api/account/code", { email: stranger, lang: "es" });
  expect([unknown.status(), await unknown.text()]).toEqual([asked.status(), await asked.text()]);
  const tap = async (e: string) => { const r = await api(other.page, "POST", "/api/account/session", { email: e }); return [r.status(), await r.text()]; };
  expect(await tap(email)).toEqual(await tap(stranger));
  const wrong = async (e: string) => { const r = await api(other.page, "POST", "/api/account/session", { email: e, code: "000000" }); return [r.status(), await r.text()].join(); };
  expect(await wrong(stranger)).toContain("wrong");
  await other.context.close();
});

test("the pass to send, which scripts can read, doesn't open an account", async ({ page }) => {
  once();
  const email = someone("vera"), other = await device(page);
  await api(page, "POST", "/api/email/code", { email, lang: "es" });
  const { pass } = (await (await page.request.post("/api/email/confirm", { data: { email, code: codeFor(email) } })).json()) as { pass: string };
  expect((await api(other.page, "POST", "/api/account/session", { email, pass })).status()).toBe(409);
  expect((await api(other.page, "POST", "/api/account/session", { email }, { "x-host-pass": pass })).status()).toBe(409);
  expect((await api(page, "POST", "/api/account/session", { email: someone("other") })).status(), "only that address").toBe(409);
  expect((await api(page, "POST", "/api/account/session", { email })).status()).toBe(200);
  expect((await api(page, "POST", "/api/account/session", { email })).status(), "once").toBe(409);
  await other.context.close();
});

test("guests can't be read where they're stored", async ({ page }) => {
  once();
  const email = someone("secreta"), phone = `+34699${Math.floor(1e5 + Math.random() * 9e5)}`, guest = someone("contacto");
  await enter(page, email);
  expect((await put(page, newId(), letterOf("Cena", { guests: [{ id: "leo001", name: "Leo", email: guest, phone }] }))).status()).toBe(200);
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? (f.name === "outbox" ? [] : walk(path.join(dir, f.name))) : [path.join(dir, f.name)]));
  for (const f of walk(DATA)) {
    let raw: Buffer;
    try { raw = readFileSync(f); } catch { continue; }
    for (const s of [email, guest, phone]) expect(raw.includes(s), `${s} in ${f}`).toBe(false);
  }
});

/* ───────────── Edit links ───────────── */

test("edit links go on working after saving; turned off, only the account gets in", async ({ page }) => {
  await seed(page, { guests });
  const email = someone("vera");
  await page.goto("/edit/draft00001/invite");
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Guarda tus invitaciones" })).toBeVisible();
  const { publishedId, editKey } = (await drafts(page))[0] as unknown as { publishedId: string; editKey: string };
  await signInAtHome(page, email);
  await page.getByRole("dialog").getByRole("button", { name: "Guardar 1" }).click();
  await saved(page);
  const withKey = () => page.request.get(`/api/v1/letters/${publishedId}`, { headers: { authorization: `Bearer ${editKey}` } });
  const agent = (text: string) => page.request.patch(`/api/v1/letters/${publishedId}`, { headers: { "x-edit-key": editKey, authorization: `Bearer ${editKey}` }, data: { editKey, nameFallback: text } });
  expect((await agent("amigos")).ok(), "an agent's key still works").toBe(true);
  expect((await withKey()).ok()).toBe(true);

  await page.goto("/edit/draft00001/invite");
  await panel(page).getByRole("button", { name: "Más", exact: true }).last().click();
  await page.getByRole("button", { name: "Anular enlaces de edición" }).click();
  await expect(page.getByText(/Nadie con un enlace de edición podrá cambiarla/)).toBeVisible();
  await axe(page);
  await page.getByRole("button", { name: "Anularlos" }).click();
  await expect(page.getByText("Enlaces de edición anulados.")).toBeVisible();
  expect((await drafts(page))[0].editKey).toBeUndefined();
  expect((await agent("nadie")).status()).toBe(403);
  // the old link says so
  const other = await device(page);
  await other.page.goto(`/e/${publishedId}#${editKey}`);
  await expect(other.page.getByText("Este enlace de edición ya no funciona.")).toBeVisible();
  await axe(other.page);
  await other.context.close();
  // and the owner goes on as before
  await page.goto("/edit/draft00001");
  await retitle(page, "Solo yo");
  await page.getByRole("button", { name: "Actualizar" }).click();
  await expect(page.getByText("Actualizada")).toBeVisible();
  expect(await (await page.request.get(`/c/${publishedId}`)).text()).toContain("Solo yo");
});

/* ───────────── Delete everything ───────────── */

test("delete everything: asks again, the links die, and the other device is cleared", async ({ page }) => {
  const { context, second } = await pair(page);
  await page.goto("/edit/draft00001/invite");
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect.poll(async () => (await drafts(page))[0].publishedId).toBeTruthy();
  const { publishedId } = (await drafts(page))[0];
  await saved(page);
  await page.goto("/es");
  await page.getByRole("button", { name: /@example\.com/ }).click();
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Borrar todo" }).click();
  await expect(box.getByText(/Los enlaces que has enviado dejan de funcionar/)).toBeVisible();
  expect((await page.request.get(`/c/${publishedId}`)).status()).toBe(200);
  await axe(page);
  await noSideScroll(page);
  await box.getByRole("button", { name: "Sí, borrar todo" }).click();
  await expect(box.getByText("Todo está borrado.")).toBeVisible();
  expect((await page.request.get(`/c/${publishedId}`)).status()).toBe(404);
  expect(await drafts(page)).toEqual([]);
  await second.goto("/es");
  await expect.poll(() => drafts(second)).toEqual([]);
  await expect(entry(second)).toBeVisible();
  await context.close();
});

test("delete everything, with part of it failing: it says so, and the account is closed", async ({ page }) => {
  await pair(page).then((p) => p.context.close());
  await page.goto("/es");
  await page.route("**/api/account", async (r) => (r.request().method() === "DELETE" ? r.fulfill({ status: 202, json: { left: true } }) : r.continue()));
  await page.getByRole("button", { name: /@example\.com/ }).click();
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Borrar todo" }).click();
  await box.getByRole("button", { name: "Sí, borrar todo" }).click();
  await expect(box.getByText("Tu cuenta está cerrada. Borrar el resto está tardando más; sigue solo.")).toBeVisible();
  await noSideScroll(page);
  expect(await drafts(page)).toEqual([]);
});

/* ───────────── Without a database ───────────── */

test("without a database it's the app of always, and offers nothing", async ({ page, baseURL }) => {
  const bare = new URL(baseURL!);
  bare.port = String(Number(bare.port) + 1);
  const at = (p: string) => new URL(p, bare).href;
  await page.goto(at("/llms.txt"));
  await page.evaluate((x) => localStorage.setItem("me:drafts", JSON.stringify([x])), { id: "draft00001", updatedAt: Date.now(), card: party() });
  await page.goto(at("/es"));
  await expect(page.getByRole("link", { name: /Cumplo 6 años/ }).first()).toBeVisible();
  await expect(entry(page)).toHaveCount(0);
  await page.goto(at("/edit/draft00001/invite"));
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByText(/¿Qué tal\?/)).toBeVisible();
  await expect(page.getByText("Guarda tus invitaciones")).toHaveCount(0);
  for (const [m, p] of [["GET", ""], ["POST", "/code"], ["POST", "/session"], ["POST", "/sync"], ["DELETE", ""]]) expect((await page.request.fetch(at(`/api/account${p}`), { method: m, headers: { origin: bare.origin } })).status()).toBe(503);
  expect(await (await page.request.get(at("/api/account/on"))).json()).toEqual({ on: false, google: false, code: false });
});

/* ───────────── Privacy ───────────── */

test("the privacy page, in six languages, linked from the footer", async ({ page }) => {
  for (const [p, h1, who] of [["/privacy", "Privacy", "Cloudcom, Spain"], ["/es/privacidad", "Privacidad", "Cloudcom, España"], ["/fr/confidentialite", "Confidentialité", "Cloudcom, Espagne"], ["/pt/privacidade", "Privacidade", "Cloudcom, Espanha"], ["/it/privacy", "Privacy", "Cloudcom, Spagna"], ["/de/datenschutz", "Datenschutz", "Cloudcom, Spanien"]]) {
    await page.goto(p);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
    await expect(page.locator("article").getByText(who)).toBeVisible();
    await expect(page.locator("article a[href^='mailto:']")).toHaveText(/^\S+@\S+\.\w+$/);
    await expect(page.locator("article mark")).toHaveCount(0);
    await expect(page.locator("meta[name=robots][content*=noindex]")).toHaveCount(0);
    expect(await (await page.request.get("/sitemap.xml")).text()).toContain(`${p}</loc>`);
    await expect(page.locator("footer").getByRole("link", { name: h1 })).toHaveAttribute("href", p);
    await noSideScroll(page);
  }
  await axe(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await axe(page);
});

test("dark: the offer, the dialog and the notes read well", async ({ page }) => {
  test.skip(!isWide(page) && page.viewportSize()!.width !== 390, "one phone and the computers");
  await page.emulateMedia({ colorScheme: "dark" });
  await seed(page, { guests });
  await page.goto("/edit/draft00001/invite");
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(page.getByRole("complementary", { name: "Guarda tus invitaciones" })).toBeVisible();
  await axe(page);
  await signInAtHome(page, someone("vera"));
  const box = page.getByRole("dialog");
  await expect(box.getByRole("button", { name: "Guardar 1" })).toBeVisible();
  await axe(page);
  await box.getByRole("button", { name: "Guardar 1" }).click();
  await expect(box.getByText("Todo está guardado.")).toBeVisible();
  await axe(page);
  for (const step of ["Cerrar sesión", "Borrar todo"]) {
    await box.getByRole("button", { name: step }).click();
    await axe(page);
    await box.getByRole("button", { name: "Volver" }).click();
  }
});

test("no other site can put the app inside theirs; a letter, yes", async ({ page }) => {
  once();
  const policy = async (p: string) => (await page.request.get(p)).headers()["content-security-policy"];
  for (const p of ["/", "/es", "/edit/x", "/stop", "/api/v1"]) expect(await policy(p)).toContain("frame-ancestors 'self'");
  const letter = await policy("/c/nothing");
  expect(letter).not.toContain("frame-ancestors");
  for (const rule of ["object-src 'none'", "base-uri 'self'", "form-action 'self'"]) expect(letter).toContain(rule);
});
