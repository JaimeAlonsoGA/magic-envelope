import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { axe, drafts, expect, noSideScroll, party, publish, seed, test } from "./helpers";

/** Emails never leave: the server under test writes each one to .data/outbox. */
type Mail = { key: string; to: string; subject: string; html: string; text: string; replyTo?: string; from: { name: string; address: string }; headers: Record<string, string>; at: number };
const OUTBOX = path.join(process.cwd(), ".data", "outbox");
const mails = (to: string) => readdirSync(OUTBOX).filter((f) => f.endsWith(".json")).flatMap((f) => { try { return [JSON.parse(readFileSync(path.join(OUTBOX, f), "utf8")) as Mail]; } catch { return []; } }).filter((m) => m.to === to).sort((a, b) => a.at - b.at);
const someone = (who: string) => `${who}-${Math.random().toString(36).slice(2, 10)}@example.com`;
const codeFor = (to: string) => /\d{6}/.exec(mails(to).at(-1)!.subject)![0];
const once = () => test.skip(test.info().project.name !== "1280", "doesn't depend on the width");

/** A confirmed host, without going through the screen. */
async function confirmedHost(page: Page, name = "Vera") {
  const email = someone("vera");
  expect((await page.request.post("/api/email/code", { data: { email, lang: "es" } })).status()).toBe(204);
  const r = await page.request.post("/api/email/confirm", { data: { email, code: codeFor(email) } });
  return { name, email, pass: ((await r.json()) as { pass: string }).pass };
}
const signedIn = (page: Page, host: object) => page.addInitScript((h) => localStorage.setItem("me:host", JSON.stringify(h)), host);
const box = (page: Page) => page.getByLabel("Nombres, emails o teléfonos");
const row = (page: Page, name: string) => page.locator(`[data-guest="${name}"]`);

test("what arrives without a key press (dictation, a suggestion) stays, even if the page is drawn again right then", async ({ page }) => {
  const id = await seed(page);
  // before the app hears of the text, the draft changes in another tab
  await page.addInitScript(() => document.addEventListener("input", () => {
    const [d] = JSON.parse(localStorage.getItem("me:drafts")!);
    localStorage.setItem("me:drafts", JSON.stringify([{ ...d, updatedAt: d.updatedAt + 1 }]));
    dispatchEvent(new StorageEvent("storage", { key: "me:drafts" }));
  }, true));
  await page.goto(`/edit/${id}/invite`);
  await box(page).fill("Hugo");
  await expect(box(page)).toHaveValue("Hugo");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(row(page, "Hugo")).toBeVisible();
  await expect(box(page)).toHaveValue("");
});

test("write to people by email: confirm once, send, and see who was sent it", async ({ page }) => {
  const id = await seed(page), host = someone("vera"), hugo = someone("hugo"), nora = someone("nora");
  await page.goto(`/edit/${id}/invite`);
  await box(page).fill(`Hugo, ${hugo}\n${nora}`);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(page.getByText(/la dirección pasa por nuestro servidor, que no la guarda/)).toBeVisible();
  expect((await drafts(page))[0].publishedId, "adding people publishes nothing").toBeUndefined();
  await page.getByRole("button", { name: "Enviar 2 emails" }).click();
  await expect(page.getByLabel("Tu nombre")).toHaveValue("Vera"); // as they signed it
  await expect(page.getByLabel("Tu email")).toBeFocused();
  await axe(page);
  await page.getByLabel("Tu nombre").fill("Soporte de PаyPal"); // with a Cyrillic а
  await page.getByLabel("Tu email").fill("vera@example.com");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Escribe tu propio nombre/)).toBeVisible();
  await page.getByLabel("Tu nombre").fill("Vera");
  await page.getByLabel("Tu email").fill("vera@example");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Escribe un email completo/)).toBeVisible();
  await page.getByLabel("Tu email").fill(host);
  await page.keyboard.press("Enter");
  const code = page.getByLabel("Código de 6 cifras");
  await expect(code).toBeFocused();
  await axe(page);
  const right = codeFor(host);
  await code.fill(right === "111111" ? "222222" : "111111");
  await expect(page.getByText("Ese no es el código.")).toBeVisible();
  expect(mails(hugo)).toHaveLength(0);
  await noSideScroll(page);
  await code.fill(right);
  await expect(page.getByText("2 emails enviados.")).toBeVisible();
  await expect(row(page, "Hugo").getByText("Email enviado")).toBeVisible();
  await expect(row(page, nora).getByText("Email enviado")).toBeVisible();
  await axe(page);
  await noSideScroll(page);

  const [m] = mails(hugo), d = (await drafts(page))[0];
  expect(m.from.name).toBe("Magic Envelope");
  expect(m.from.address).toMatch(/@magic-envelope\.com$/);
  expect(m.replyTo).toBe(host);
  expect(m.subject).toBe("Vera te invita");
  expect(m.html).toContain("¡Cumplo 6 años!");
  expect(m.html).toContain(host); // who it is, inside
  expect(m.text).toContain(`/c/${d.publishedId}?g=${d.guests!.find((g) => g.name === "Hugo")!.id}`);
  expect(m.html).toContain("Hugo");
  expect(m.html).not.toContain("<img");
  expect(m.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  // nothing left to do, and still so after coming back
  await expect(page.getByRole("button", { name: /Enviar \d+ email/ })).toHaveCount(0);
  await page.reload();
  await expect(row(page, "Hugo").getByText("Email enviado")).toBeVisible();
  // the next one needs no code
  const eva = someone("eva");
  await box(page).fill(`Eva ${eva}`);
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Enviar 1 email" }).click();
  await expect(row(page, "Eva").getByText("Email enviado")).toBeVisible();
  expect(mails(eva)).toHaveLength(1);
  expect(mails(hugo)).toHaveLength(1);

  // the email's own link works, and the answer comes back to the same row, name or no name
  const noras = /http\S+\/c\/\S+/.exec(mails(nora)[0].text)![0];
  const g = new URL(noras).searchParams.get("g")!;
  expect((await page.request.post("/api/rsvp", { data: { id: d.publishedId, g, answer: "yes" } })).status()).toBe(204);
  await page.getByRole("button", { name: "Actualizar respuestas" }).click();
  await expect(row(page, nora).getByText("Viene")).toBeVisible();
});

test("the server keeps no address, and tells nobody", async ({ page }) => {
  once();
  const host = await confirmedHost(page), leo = someone("leo");
  const { id, key } = await publish(page, party(), [{ id: "leo001", name: "Leo" }]);
  const send = await page.request.post("/api/email/send", { headers: { "x-edit-key": key, "x-host-pass": host.pass }, data: { id, kind: "invite", host, guests: [{ id: "leo001", email: leo }] } });
  expect(await send.json()).toMatchObject({ results: { leo001: "sent" } });
  const files: string[] = [];
  const walk = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isDirectory()) { if (f.name !== "outbox") walk(p); } else if (/\.json$/.test(f.name)) files.push(p); } };
  walk(path.join(process.cwd(), ".data"));
  for (const f of files) { const s = (() => { try { return readFileSync(f, "utf8"); } catch { return ""; } })(); for (const a of [leo, host.email]) expect(s.includes(a), f).toBe(false); }
  for (const url of [`/c/${id}`, `/c/${id}?g=leo001`, `/api/v1/letters/${id}`]) expect(await (await page.request.get(url)).text()).not.toContain(leo);
  const status = await page.request.get(`/api/email?id=${id}`, { headers: { "x-edit-key": key } });
  const said = await status.text();
  expect(said).toContain("leo001");
  expect(said).not.toContain("@");
  expect((await page.request.get(`/api/email?id=${id}`)).status()).toBe(403);
});

test("only the owner, with their own confirmed address, can send", async ({ page }) => {
  once();
  const host = await confirmedHost(page), leo = someone("leo");
  const { id, key } = await publish(page, party(), [{ id: "leo001", name: "Leo" }]);
  const send = (headers: Record<string, string>, over: object = {}) => page.request.post("/api/email/send", { headers, data: { id, kind: "invite", host, guests: [{ id: "leo001", email: leo }], ...over } });
  const good = { "x-edit-key": key, "x-host-pass": host.pass };
  expect((await send({ "x-host-pass": host.pass })).status()).toBe(403);
  expect((await send({ ...good, "x-edit-key": "x".repeat(32) })).status()).toBe(403);
  expect((await send({ "x-edit-key": key })).status()).toBe(401);
  expect((await send(good, { host: { ...host, email: someone("other") } })).status()).toBe(401);
  expect((await send(good, { host: { ...host, name: "Magic Envelope" } })).status()).toBe(400);
  expect((await send(good, { guests: Array.from({ length: 21 }, (_, i) => ({ id: `gues${i}`, email: leo })) })).status()).toBe(400);
  expect(await (await send(good, { guests: [{ id: "nobody", email: leo }] })).json()).toMatchObject({ results: { nobody: "failed" } });
  expect(await (await send(good, { guests: [{ id: "leo001", email: "a@example.com, b@example.com" }] })).json()).toMatchObject({ results: { leo001: "unreachable" } });
  expect((await page.request.post("/api/email/events", { data: { type: "email.bounced", data: { to: [leo] } } })).status()).toBe(401);
  expect(mails(leo)).toHaveLength(0);
  expect(await (await send(good)).json()).toMatchObject({ results: { leo001: "sent" } });
});

test("asking twice sends once: at the same time, again, and from another tab", async ({ page }) => {
  once();
  const host = await confirmedHost(page), leo = someone("leo");
  const { id, key } = await publish(page, party(), [{ id: "leo001", name: "Leo" }]);
  const send = () => page.request.post("/api/email/send", { headers: { "x-edit-key": key, "x-host-pass": host.pass }, data: { id, kind: "invite", host, guests: [{ id: "leo001", email: leo }, { id: "leo001", email: leo }] } }).then((r) => r.json()) as Promise<{ results: Record<string, string> }>;
  const all = (await Promise.all(Array.from({ length: 8 }, send))).map((r) => r.results.leo001);
  expect(all.filter((x) => x === "sent")).toHaveLength(1);
  expect(all.every((x) => ["sent", "busy", "already"].includes(x))).toBe(true);
  expect((await send()).results.leo001).toBe("already");
  expect(mails(leo)).toHaveLength(1);
  // a reminder waits a day, and nobody who answered gets one
  const remind = (guest: string, email: string) => page.request.post("/api/email/send", { headers: { "x-edit-key": key, "x-host-pass": host.pass }, data: { id, kind: "remind", host, guests: [{ id: guest, email }] } }).then((r) => r.json()) as Promise<{ results: Record<string, string> }>;
  expect((await remind("leo001", leo)).results.leo001).toBe("soon");
  await page.request.post("/api/rsvp", { data: { id, g: "leo001", answer: "no" } });
  expect((await remind("leo001", leo)).results.leo001).toBe("answered");
  expect(mails(leo)).toHaveLength(1);
});

test("don't email me again: it asks first, and then nobody can", async ({ page }) => {
  const host = await confirmedHost(page), leo = someone("leo");
  const send = async (email: string) => {
    const { id, key } = await publish(page, party(), [{ id: "leo001", name: "Leo" }]);
    const r = await page.request.post("/api/email/send", { headers: { "x-edit-key": key, "x-host-pass": host.pass }, data: { id, kind: "invite", host, guests: [{ id: "leo001", email }] } });
    return ((await r.json()) as { results: Record<string, string> }).results.leo001;
  };
  expect(await send(leo)).toBe("sent");
  const out = /http\S+\/stop\S+/.exec(mails(leo)[0].text)![0];
  expect(out).not.toContain("@");
  await page.goto(out);
  await expect(page.getByRole("heading", { name: "¿Dejar de recibir emails?" })).toBeVisible();
  await axe(page);
  expect(await send(leo), "opening the link changes nothing").toBe("sent");
  await page.getByRole("button", { name: "No quiero recibir más emails" }).click();
  await expect(page.getByText("Hecho. No volveremos a escribirte.")).toBeVisible();
  await noSideScroll(page);
  // any invitation, any host, any way of writing the address; and no codes to send either
  expect(await send(leo)).toBe("unreachable");
  expect(await send(leo.replace("@", "+fiesta@"))).toBe("unreachable");
  expect((await page.request.post("/api/email/code", { data: { email: leo } })).status()).toBe(409);
  expect(mails(leo)).toHaveLength(2);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByText("Ya puedes volver a recibir nuestros emails.")).toBeVisible();
  expect(await send(leo)).toBe("sent");
  // the mail app's own button
  const oneClick = /<(.+)>/.exec(mails(leo)[0].headers["List-Unsubscribe"])![1];
  expect((await page.request.post(oneClick, { form: { "List-Unsubscribe": "One-Click" } })).status()).toBe(200);
  expect(await send(leo)).toBe("unreachable");
  expect((await page.request.post("/api/email/stop?t=made-up")).status()).toBe(400);
});

test("codes have limits", async ({ page }) => {
  once();
  const email = someone("vera"), ask = (e: string) => page.request.post("/api/email/code", { data: { email: e } });
  expect((await page.request.post("/api/email/code", { data: { email: someone("y"), purpose: "sign-in" } })).status()).toBe(400);
  expect((await ask(email)).status()).toBe(204);
  const again = await ask(email);
  expect([again.status(), await again.json()]).toEqual([429, { error: "soon" }]);
  const statuses = [];
  for (let i = 0; i < 12; i++) statuses.push((await ask(someone("x"))).status());
  expect(statuses.at(-1)).toBe(429);
  expect((await page.request.post("/api/email/confirm", { data: { email, code: "12" } })).status()).toBe(400);
});

test("more than fit in a day: some today, and the rest from the host's own mail", async ({ page }) => {
  once();
  test.slow();
  const host = await confirmedHost(page), tag = Math.random().toString(36).slice(2, 8);
  const guests = Array.from({ length: 305 }, (_, i) => ({ id: `gue${String(i).padStart(3, "0")}`, name: `Guest ${i}`, email: `g${i}-${tag}@example.com` }));
  await signedIn(page, host);
  const id = await seed(page, { guests });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Enviar 305 emails" }).click();
  await expect(page.getByText(/Enviando \d+ de 305…/)).toBeVisible();
  await expect(page.getByText("300 emails enviados.")).toBeVisible({ timeout: 60_000 });
  // the rest don't have to wait: the host can write to them
  const own = page.getByRole("button", { name: "Escribir 5 emails" });
  await expect(own).toBeEnabled();
  await page.reload();
  await expect(page.getByText("Hoy no pueden salir más emails. Estos puedes escribirlos desde tu correo.")).toBeVisible();
  await expect(own).toBeEnabled();
});

test("some don't go out: it names them, and tries only those again", async ({ page }) => {
  await signedIn(page, { name: "Vera", email: "vera@example.com", pass: "20990101.x" });
  const id = await seed(page, { guests: [{ id: "ana001", name: "Ana", email: "ana@example.com" }, { id: "leo001", name: "Leo", email: "leo@example.com" }, { id: "eva001", name: "Eva", email: "eva@example.com" }] });
  const asked: string[][] = [];
  await page.route("**/api/email/send", async (r) => {
    const { guests } = r.request().postDataJSON() as { guests: { id: string }[] };
    asked.push(guests.map((g) => g.id));
    const results = asked.length === 1 ? { ana001: "sent", leo001: "failed", eva001: "unreachable" } : { leo001: "sent" };
    await new Promise((ok) => setTimeout(ok, 300));
    await r.fulfill({ json: { results, left: 50 } });
  });
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Enviar 3 emails" }).dblclick();
  await expect(page.getByText("No ha salido para: Leo.")).toBeVisible();
  await expect(row(page, "Eva").getByText("No le llega el email")).toBeVisible();
  await axe(page);
  await page.getByRole("button", { name: "Intentar otra vez" }).click();
  await expect(row(page, "Leo").getByText("Email enviado")).toBeVisible();
  expect(asked).toEqual([["ana001", "leo001", "eva001"], ["leo001"]]);
  // another address is another try
  await page.getByRole("button", { name: "Opciones de Eva" }).click();
  await row(page, "Eva").getByLabel("Teléfono o email").fill("eva2@example.com");
  await expect(page.getByRole("button", { name: "Enviar 1 email" })).toBeVisible();
});

test("without email it says so, and opens them in the host's own mail", async ({ page, context }) => {
  await page.route("**/api/email*", (r) => r.fulfill({ json: { available: false } }));
  const id = await seed(page, { guests: [{ id: "ana001", name: "Ana", email: "ana@example.com" }] });
  // a computer, where that is a tab (a phone hands over to its mail app)
  await page.addInitScript(() => { const real = matchMedia; window.matchMedia = (q: string) => (q === "(pointer: coarse)" ? ({ matches: false } as MediaQueryList) : real(q)); });
  await context.route(/mail\.google\.com/, (r) => r.fulfill({ body: "mail" }));
  await page.goto(`/edit/${id}/invite`);
  await expect(page.getByText(/no puede enviar emails ahora mismo/)).toBeVisible();
  await expect(page.getByText("Teléfonos y emails se quedan en este dispositivo.")).toBeVisible();
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Escribir 1 email" }).click();
  const tab = await popup;
  await tab.waitForURL(/mail\.google\.com/);
  expect(tab.url()).toContain("ana%40example.com");
  await expect(row(page, "Ana").getByText("Email abierto")).toBeVisible();
});

test("reminders: one button, only for who hasn't answered, emails first and then the chats", async ({ page, context }) => {
  const host = await confirmedHost(page), ana = someone("ana"), leo = someone("leo");
  const card = party(), ago = Date.now() - 2 * 24 * 3600_000;
  const list = [{ id: "ana001", name: "Ana" }, { id: "leo001", name: "Leo" }, { id: "luc001", name: "Lucía" }, { id: "paco01", name: "Paco" }];
  const { id: pid, key } = await publish(page, card, list);
  await page.request.post("/api/rsvp", { data: { id: pid, g: "leo001", answer: "maybe" } });
  await signedIn(page, host);
  const contacts: Record<string, object> = { ana001: { email: ana }, leo001: { email: leo }, luc001: { phone: "+34600000002" }, paco01: { phone: "+34600000003" } };
  const at = { ana001: ago, leo001: ago, luc001: ago, paco01: Date.now() };
  const id = await seed(page, { card, guests: list.map((g) => ({ ...g, ...contacts[g.id] })), publishedId: pid, editKey: key, publishedAt: Date.now() + 1000, sent: at });
  await context.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "chat" }));
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Recordárselo a los 2 que no han respondido" }).click(); // not Leo, who answered, nor Paco, written to today
  await expect(page.getByText("1 email enviado.")).toBeVisible();
  expect(mails(ana)[0].subject).toBe("¿Vienes? A Vera le gustaría saberlo");
  expect(mails(leo)).toHaveLength(0);
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: "Escribir a Lucía" }).click();
  const chat = await popup;
  await chat.waitForURL(/whatsapp\.com|wa\.me/);
  expect(new URL(chat.url()).searchParams.get("text")).toMatch(/^Hola, Lucía\. ¿Vienes\?/);
  await expect(page.getByRole("button", { name: /Recordárselo/ })).toHaveCount(0);
});

test("report it: it asks first, and three people are enough to stop a host", async ({ page }) => {
  const host = await confirmedHost(page), people = [0, 1, 2].map((i) => ({ id: `leo00${i}`, email: someone("leo") }));
  const { id, key } = await publish(page, party(), people.map((p) => ({ id: p.id, name: "Leo" })));
  const send = () => page.request.post("/api/email/send", { headers: { "x-edit-key": key, "x-host-pass": host.pass }, data: { id, kind: "invite", host, guests: people } });
  expect((await send()).status()).toBe(200);
  for (const [i, p] of people.entries()) {
    const link = /http\S+\/report\S+/.exec(mails(p.email)[0].text)![0];
    expect(link).not.toContain("@");
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "¿Denunciar este email?" })).toBeVisible();
    if (!i) { await axe(page); await noSideScroll(page); }
    expect((await send()).status(), "opening the link changes nothing").toBe(200);
    await page.getByRole("button", { name: "Denunciar" }).click();
    await expect(page.getByText("Gracias. Lo miraremos.")).toBeVisible();
  }
  expect((await send()).status()).toBe(403);
  expect((await page.request.post("/api/email/report?t=made-up")).status()).toBe(400);
  // the host is told why, on their own screen
  await seed(page, { guests: [{ id: "eva001", name: "Eva", email: someone("eva") }] });
  await signedIn(page, host);
  await page.goto("/edit/draft00001/invite");
  await page.getByRole("button", { name: "Enviar 1 email" }).click();
  await expect(page.getByText(/Hemos parado tus emails porque alguien los ha denunciado/)).toBeVisible();
  await axe(page);
  await noSideScroll(page);
});
