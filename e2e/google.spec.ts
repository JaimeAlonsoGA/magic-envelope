import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { axe, drafts, expect, noSideScroll, panel, seed, test } from "./helpers";

/** "Continue with Google". Google is an imitation (tests/google.mjs), at another address, so for the browser it's another site. */
const OUTBOX = path.join(process.cwd(), ".data", "outbox");
const mails = (to: string) => readdirSync(OUTBOX).filter((f) => f.endsWith(".json")).flatMap((f) => { try { return [JSON.parse(readFileSync(path.join(OUTBOX, f), "utf8")) as { to: string; subject: string; at: number }]; } catch { return []; } }).filter((m) => m.to === to).sort((a, b) => a.at - b.at);
const codeFor = (to: string) => /\d{6}/.exec(mails(to).at(-1)!.subject)![0];
const someone = (who: string, at = "gmail.com") => `${who}${Math.random().toString(36).slice(2, 10)}@${at}`;
const once = () => test.skip(test.info().project.name !== "1280", "doesn't depend on the width");
const INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.30.90";

const guests = [{ id: "leo001", name: "Leo", email: "leo-guest@example.com", phone: "+34600111222" }, { id: "ana001", name: "Ana" }];
const button = (page: Page) => page.getByRole("button", { name: "Continuar con Google" });
const offer = (page: Page) => page.getByRole("complementary", { name: "Guárdalo en tu email" });
/** On the imitation's page. */
async function choose(page: Page, email: string) {
  await expect(page.getByRole("heading", { name: "Not Google: a test" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Continue" }).click();
}
/** Until the offer shows. */
async function sent(page: Page, draft: object = { guests }) {
  const id = await seed(page, draft);
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await expect(offer(page)).toBeVisible();
  return id;
}
/** One with an account, made with a code. */
async function withCode(page: Page, email: string) {
  const headers = { origin: new URL(test.info().project.use.baseURL!).origin };
  expect((await page.request.post("/api/account/code", { data: { email, lang: "es" }, headers })).status()).toBe(204);
  expect((await page.request.post("/api/account/session", { data: { email, code: codeFor(email) }, headers })).ok()).toBe(true);
  await page.context().clearCookies();
}

test("one tap at Google, and they're back where they were with everything saved", async ({ page }) => {
  const email = someone("ana");
  const id = await sent(page);
  await expect(button(page)).toBeVisible();
  // first, and as wide as the one under it
  const [g, c] = [await button(page).boundingBox(), await page.getByRole("button", { name: "Recibir un código" }).boundingBox()];
  expect(g!.y).toBeLessThan(c!.y);
  expect(Math.abs(g!.width - c!.width)).toBeLessThan(1);
  expect(Math.abs(g!.x - c!.x)).toBeLessThan(1);
  await axe(page);
  await noSideScroll(page);

  await button(page).click();
  await choose(page, email);
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeInViewport();
  expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe(`/edit/${id}/invite`);
  const [d] = await drafts(page);
  expect(d.guests).toEqual(guests);
  expect((d.saved as { v: number }).v).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("me:google"))).toBeNull();
  expect(mails(email), "no email was needed").toHaveLength(0);
  await axe(page);
  await noSideScroll(page);

  // and from the home, on a device that knows nothing
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.goto("/es");
  await page.getByRole("button", { name: "Guardar o abrir con mi email" }).click();
  await axe(page);
  await noSideScroll(page);
  await page.getByRole("dialog").getByRole("button", { name: "Continuar con Google" }).click();
  await choose(page, email);
  await expect(page.getByRole("dialog").getByText("Todo está guardado.")).toBeVisible();
  await expect(page.getByRole("dialog").getByText(email)).toBeVisible();
  await expect.poll(async () => (await drafts(page))[0]?.guests).toEqual(guests);
});

test("what was written a moment before leaving, and what they left out, is as they left it", async ({ page }) => {
  once();
  await seed(page, { guests });
  await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem("me:drafts")!);
    localStorage.setItem("me:drafts", JSON.stringify([...all, { ...all[0], id: "draft00002", guests: [], card: { ...all[0].card, blocks: all[0].card.blocks.map((b: { id: string }) => (b.id === "b-head" ? { ...b, text: "La de otra persona" } : b)) } }]));
  });
  await page.goto("/edit/draft00001");
  await page.locator("[aria-labelledby^=b-head]").click();
  await panel(page).getByRole("textbox").fill("Recién escrito");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Invitar" }).first().click();
  await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await offer(page).getByRole("checkbox", { name: /La de otra persona/ }).uncheck();
  await button(page).click();
  await choose(page, someone("ana"));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  const [one, two] = ["draft00001", "draft00002"].map((id, _, __, all = drafts(page)) => all.then((l) => l.find((d) => d.id === id)!));
  expect((await one).card.blocks[0].text).toBe("Recién escrito");
  expect((await one).saved).toBeTruthy();
  expect((await two).saved).toBeUndefined();
});

test("they change their mind, with Google's button or the browser's: nothing is lost and it can be tried again", async ({ page }) => {
  once();
  const id = await sent(page);
  await button(page).click();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(offer(page)).toBeVisible();
  await expect(button(page)).toBeEnabled();
  await expect(offer(page).getByRole("alert")).toHaveCount(0);
  expect(new URL(page.url()).hash).toBe("");
  await button(page).click();
  await expect(page.getByRole("heading", { name: "Not Google: a test" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/edit/${id}/invite$`));
  expect((await drafts(page))[0].guests).toEqual(guests);
  if (!(await offer(page).isVisible())) await page.getByRole("button", { name: "Copiar enlace", exact: true }).click();
  await button(page).click();
  await choose(page, someone("ana"));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
});

test("the address of another provider that has an account: a code, only once", async ({ page }) => {
  const email = someone("bea", "example.com");
  await withCode(page, email);
  await sent(page);
  // the account was made moments ago: wait until another code can be asked for
  test.setTimeout(120_000);
  await page.waitForTimeout(30_000);
  await button(page).click();
  await choose(page, email);
  const code = offer(page).getByLabel("Código de 6 cifras");
  await expect(code).toBeFocused();
  await expect(offer(page).getByText(`Escribe el código que hemos enviado a ${email}. Solo esta vez.`)).toBeVisible();
  await axe(page);
  await noSideScroll(page);
  await code.fill(codeFor(email));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  // the next time, Google is enough
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
  await page.goto("/es");
  await page.getByRole("button", { name: "Guardar o abrir con mi email" }).click();
  await button(page).click();
  await choose(page, email);
  await expect(page.getByRole("dialog").getByText("Todo está guardado.")).toBeVisible();
});

test("delete everything, showing it's them with Google; another Google account doesn't do", async ({ page }) => {
  once();
  const email = someone("ana");
  await sent(page);
  await button(page).click();
  await choose(page, email);
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  // as if that had been a while ago
  let old = true;
  await page.route("**/api/account", async (r) => (old && r.request().method() === "DELETE" ? r.fulfill({ status: 403, json: { error: "again" } }) : r.continue()));
  await page.goto("/es");
  await page.getByRole("button", { name: email }).click();
  const box = page.getByRole("dialog");
  await box.getByRole("button", { name: "Borrar todo" }).click();
  await box.getByRole("button", { name: "Sí, borrar todo" }).click();
  await expect(box.getByRole("heading", { name: "Primero, demuestra que eres tú." })).toBeVisible();
  await axe(page);
  await button(page).click();
  await choose(page, someone("eve"));
  await expect(box.getByText(/Esa cuenta de Google no abre esta/)).toBeVisible();
  await expect(box.getByText(email)).toBeVisible();
  await button(page).click();
  await choose(page, email);
  await expect(box.getByRole("button", { name: "Sí, borrar todo" })).toBeVisible();
  old = false;
  await box.getByRole("button", { name: "Sí, borrar todo" }).click();
  await expect(box.getByText("Todo está borrado.")).toBeVisible();
});

test("a link that looks like coming back from Google does nothing", async ({ page }) => {
  once();
  await page.goto(`/es#google=${"x".repeat(43)}`);
  await expect(page.getByRole("button", { name: "Guardar o abrir con mi email" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(new URL(page.url()).hash).toBe("");
});

test("the trip is safe with the browser: no script can read its cookie, and the session is never sent from elsewhere", async ({ page }) => {
  once();
  await sent(page);
  await button(page).click();
  await choose(page, someone("ana"));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
  const jar = Object.fromEntries((await page.context().cookies()).map((c) => [c.name, c]));
  expect([jar["me-google"].httpOnly, jar["me-google"].sameSite]).toEqual([true, "Lax"]);
  expect([jar["me-session"].httpOnly, jar["me-session"].sameSite]).toEqual([true, "Strict"]);
  expect(await page.evaluate(() => document.cookie)).not.toContain("me-");
  // nothing of Google's was loaded by our pages
  const seen: string[] = [];
  page.on("request", (r) => seen.push(new URL(r.url()).hostname));
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(seen.filter((h) => h !== "localhost")).toEqual([]);
});

/* ───────────── Where one of the ways isn't there ───────────── */

test("inside Instagram or WhatsApp only the code is offered, and it works", async ({ page }) => {
  once();
  await page.addInitScript((ua) => Object.defineProperty(navigator, "userAgent", { get: () => ua }), INSTAGRAM);
  const email = someone("carla", "example.com");
  await sent(page);
  await expect(offer(page).getByRole("textbox", { name: "Tu email" })).toBeVisible();
  await expect(button(page)).toHaveCount(0);
  await offer(page).getByRole("textbox", { name: "Tu email" }).fill(email);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Código de 6 cifras")).toBeVisible();
  await page.getByLabel("Código de 6 cifras").fill(codeFor(email));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
});

test("without our emails, Google is the only button, and it works", async ({ page }) => {
  once();
  await page.route("**/api/account/on", (r) => r.fulfill({ json: { on: true, google: true, code: false } }));
  await sent(page);
  await expect(button(page)).toBeVisible();
  await expect(offer(page).getByLabel("Tu email")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Recibir un código" })).toHaveCount(0);
  await axe(page);
  await button(page).click();
  await choose(page, someone("ana"));
  await expect(page.getByText("Guardado. 1 invitación en tu cuenta.")).toBeVisible();
});

test("without Google's settings it's as it was: a code", async ({ page }) => {
  once();
  await page.route("**/api/account/on", (r) => r.fulfill({ json: { on: true, google: false, code: true } }));
  await sent(page);
  await expect(page.getByRole("button", { name: "Recibir un código" })).toBeVisible();
  await expect(button(page)).toHaveCount(0);
});

test("no more codes today: it points to Google", async ({ page }) => {
  once();
  await page.route("**/api/account/code", (r) => r.fulfill({ status: 429, json: { error: "full" } }));
  await sent(page);
  await offer(page).getByLabel("Tu email").fill(someone("ana"));
  await page.keyboard.press("Enter");
  await expect(offer(page).getByText("Hoy no pueden salir más emails. Usa Google.")).toBeVisible();
  await expect(button(page)).toBeVisible();
  await axe(page);
});

test("no more emails today: Invite goes on to WhatsApp and to the host's own mail", async ({ page }) => {
  await page.route("**/api/email/code", (r) => r.fulfill({ status: 429, json: { error: "full" } }));
  const id = await seed(page, { guests: [{ id: "leo001", name: "Leo", email: "leo-guest@example.com" }, { id: "ana001", name: "Ana", phone: "+34600111222" }] });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Enviar 1 email" }).click();
  await page.getByLabel("Tu nombre").fill("Vera");
  await page.getByLabel("Tu email").fill("vera@example.com");
  await page.keyboard.press("Enter");
  // whoever has a phone first, and then the rest from their own mail
  await expect(page.getByRole("button", { name: "Escribir a 1 por WhatsApp" })).toBeEnabled();
  await page.getByRole("button", { name: "Opciones de Ana" }).click();
  await page.getByRole("button", { name: /Quitar/ }).first().click();
  await expect(page.getByRole("button", { name: "Escribir 1 email" })).toBeEnabled();
  await expect(page.getByText("Hoy no pueden salir más emails. Estos puedes escribirlos desde tu correo.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar por WhatsApp" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Copiar enlace", exact: true })).toBeEnabled();
  await axe(page);
  await noSideScroll(page);
});

test("in the six languages the button fits on one line", async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 320, "the narrowest");
  const name = { "/": "Continue with Google", "/es": "Continuar con Google", "/fr": "Continuer avec Google", "/pt": "Continuar com o Google", "/it": "Continua con Google", "/de": "Weiter mit Google" };
  for (const [at, text] of Object.entries(name)) {
    if (at === "/") await page.context().addCookies([{ name: "lang", value: "en", url: test.info().project.use.baseURL! }]);
    await page.goto(at === "/" ? "/?x" : at);
    if (at === "/" && !page.url().includes("/?")) continue; // it went to the language of the browser
    await page.getByRole("button", { name: /mail|Mail/ }).first().click();
    const b = page.getByRole("dialog").getByRole("button", { name: text });
    await expect(b).toBeVisible();
    expect((await b.boundingBox())!.height).toBeLessThan(46);
    await noSideScroll(page);
  }
});

test("dark: Google's button keeps its colours and reads well", async ({ page }) => {
  test.skip(![390, 1440].includes(page.viewportSize()!.width), "a phone and a computer");
  await page.emulateMedia({ colorScheme: "dark" });
  await sent(page);
  await axe(page);
});
