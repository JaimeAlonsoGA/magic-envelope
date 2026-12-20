import type { Page } from "@playwright/test";
import { DEFAULT } from "../src/lib/closure/defaults";
import { closing } from "../src/lib/closure/look";
import { Closure } from "../src/lib/closure/model";
import { cardStyle } from "../src/lib/envelope";
import { KINDS, type Card } from "../src/lib/model";
import { drafts, expect, isWide, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";

const DOT = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGUlEQVQokWM4Y2xMEmIY1WA8GkpnhmvSAABHizIQeUoJ2gAAAABJRU5ErkJggg==", "base64");
type Shut = { closure?: { type: string; finish?: string; color?: string; art?: { type: string; emoji?: string; text?: string; src?: string; strokes?: unknown[] } }; seal: string };
const shut = async (page: Page) => (await drafts(page))[0].card as unknown as Shut;
const choice = (page: Page, name: string) => panel(page).getByRole("group", { name: "Cierre" }).getByRole("button", { name, exact: true });
const sticker = (art: object, finish = "vinyl", more = {}) => ({ ...party(), closure: { type: "sticker", art, finish, ...more } });

async function toBack(page: Page) {
  await page.getByRole("button", { name: /sobre/i }).first().click();
  const back = page.getByRole("button", { name: /^abrir/i }).first();
  await expect(back).toBeVisible();
  return back;
}
/** What was drawn over the envelope: a picture that has come, not an empty canvas. */
const drawn = (page: Page) => page.locator("main.reveal canvas").evaluateAll((all) => all.some((c) => {
  const k = c as HTMLCanvasElement;
  return k.width > 0 && k.getContext("2d")!.getImageData(0, 0, k.width, k.height).data.some((v) => v > 0);
}));

test("every occasion closes with something of its own: a ticket for events, a sticker for the rest", () => {
  for (const kind of KINDS) {
    const own = DEFAULT[kind];
    expect(Closure.safeParse(own.closure).success, kind).toBe(true);
    expect(own.pick.length, kind).toBe(5);
  }
  for (const kind of ["event", "concert", "conference", "hackathon"] as const) expect(DEFAULT[kind].closure.type, kind).toBe("ticket");
  for (const kind of ["wedding", "letter", "birthday", "thanks"] as const) expect(DEFAULT[kind].closure.type, kind).toBe("sticker");
});

test("a letter sent before keeps its wax: mark, colour and shape", () => {
  const look = (seal: string, more = {}) => closing({ ...party(), seal, ...more } as unknown as Card, cardStyle(party() as unknown as Card));
  expect(look("icon:cake")).toMatchObject({ type: "sticker", look: { finish: "wax", shape: "scallop" } });
  expect(look("duo:A|J", { sealShape: "round" })).toMatchObject({ look: { finish: "wax", shape: "round" } });
  expect(JSON.stringify(look("duo:A|J"))).toContain('"couple","a":"A","b":"J"');
  expect(look("").type).toBe("none");
});

test("the closure is changed on the envelope: one row, the rest under More, and undone", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await page.getByRole("button", { name: "Cierre", exact: true }).filter({ hasText: "Cierre" }).click();
  await expect(panel(page)).toHaveAccessibleName("Cierre");
  await expect(panel(page).getByRole("group", { name: "Cierre" }).getByRole("button")).toHaveText([/Entrada$/, "Emoji", "Letras", "Dibujo", "Foto", "Cremallera", "Lazo"]);
  await expect(panel(page).getByRole("button", { name: "Metal" })).toBeHidden();
  expect((await shut(page)).closure).toBeUndefined(); // looking changes nothing

  await choice(page, "Entrada").click();
  expect((await shut(page)).closure).toEqual({ type: "ticket" });
  await choice(page, "Emoji").click();
  await panel(page).getByRole("button", { name: "🎈" }).click();
  expect((await shut(page)).closure).toMatchObject({ type: "sticker", art: { type: "emoji", emoji: "🎈" } });

  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  await panel(page).getByRole("button", { name: "Metal", exact: true }).click();
  expect((await shut(page)).closure).toMatchObject({ finish: "metal", art: { emoji: "🎈" } });
  await panel(page).getByRole("button", { name: "Menos", exact: true }).click();
  await expect(panel(page).getByRole("button", { name: "Metal", exact: true })).toBeHidden();

  await choice(page, "Letras").click();
  const field = panel(page).getByRole("textbox");
  await expect(field).toHaveValue("V"); // Vera signs
  await field.fill("VERA 6 AÑOS");
  await expect(field).toHaveValue("VERA "); // five at most
  expect((await shut(page)).closure?.art).toEqual({ type: "text", text: "VERA" });
  await field.fill("");
  expect((await shut(page)).closure?.art).toEqual({ type: "text", text: "VERA" }); // never an empty sticker

  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(async () => (await shut(page)).closure?.art?.text).not.toBe("VERA");
  await noSideScroll(page);

  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  await panel(page).getByRole("button", { name: "Sin cierre" }).click();
  expect((await shut(page)).closure).toEqual({ type: "none" });
});

test("a drawing and a photo become the sticker", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await page.getByRole("button", { name: "Cierre", exact: true }).filter({ hasText: "Cierre" }).click();
  await choice(page, "Dibujo").click();
  const pad = panel(page).getByRole("img");
  await pad.scrollIntoViewIfNeeded();
  const b = (await pad.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.8, b.y + b.height * 0.8, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await shut(page)).closure?.art?.strokes?.length).toBe(1); // the sketch it began with is gone
  const [line] = (await shut(page)).closure!.art!.strokes as number[][][];
  expect(line.length).toBeGreaterThan(3);

  const chooser = page.waitForEvent("filechooser");
  await choice(page, "Foto").click();
  await (await chooser).setFiles({ name: "dot.png", mimeType: "image/png", buffer: DOT });
  await expect.poll(async () => (await shut(page)).closure?.art?.src ?? "").toMatch(/^\/api\/file\//);
  await choice(page, "Dibujo").click(); // each is as it was left
  expect(((await shut(page)).closure!.art!.strokes as unknown[]).length).toBe(1);
});

for (const [name, card, stays] of [
  ["a sticker peels off and stays on the letter", sticker({ type: "emoji", emoji: "🎈" }), true],
  ["wax breaks", party(), false],
  ["a ticket tears", { ...party(), closure: { type: "ticket" } }, false],
] as [string, { closure?: { type: string } }, boolean][]) test(`${name}: by tap, by pulling and by keyboard`, async ({ page }) => {
  const { id } = await publish(page, card);
  for (const how of ["tap", "pull", "key"] as const) {
    await page.goto(`/c/${id}`);
    const back = await toBack(page);
    if (card.closure?.type !== "ticket") await expect.poll(() => drawn(page)).toBe(true);
    await page.waitForTimeout(1200);
    const b = (await back.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height * 0.55;
    if (how === "tap") await page.mouse.click(x, y);
    else if (how === "key") { await back.focus(); await page.keyboard.press("Enter"); }
    else {
      // let go too soon: it goes back, still closed
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 8, y - 4, { steps: 3 }); await page.mouse.up();
      await page.waitForTimeout(400);
      await expect(page.locator("main.reveal > [inert]")).not.toHaveCount(0);
      const [dx, dy] = [0.3, 0.5]; // any way will do
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + b.width * dx, y + b.height * dy, { steps: 12 }); await page.mouse.up();
    }
    await expect(page.locator("main.reveal > [inert]"), how).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("[data-keepsake]"), how).toHaveCount(stays ? 1 : 0);
  }
});

test("with reduced motion it opens at once, and the sticker is still kept", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { id } = await publish(page, sticker({ type: "text", text: "OLÉ" }, "holo"));
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await expect(page.locator("[data-keepsake]")).toBeVisible();
});

test("a closure that can't be drawn never keeps the letter shut", async ({ page }) => {
  await page.route("**/closure.webp*", (r) => r.fulfill({ status: 503 }));
  const { id } = await publish(page, sticker({ type: "emoji", emoji: "🎈" }));
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await expect(page.locator("[data-keepsake]:visible")).toHaveCount(0);
});

test("the guest's picture is small and kept; the preview carries it", async ({ page, request }) => {
  const { id } = await publish(page, sticker({ type: "emoji", emoji: "🎈" }, "holo"));
  const asked = page.waitForResponse(/closure\.webp/);
  await page.goto(`/c/${id}`);
  const r = await asked;
  expect(r.headers()["content-type"]).toBe("image/webp");
  expect(r.headers()["cache-control"]).toContain("immutable");
  expect((await r.body()).length).toBeLessThan(40_000);
  const preview = async (card: object) => (await request.get(`/c/${(await publish(page, card)).id}/preview.png`)).body();
  const [with_, without] = await Promise.all([preview(sticker({ type: "emoji", emoji: "🎈" })), preview({ ...party(), closure: { type: "none" } })]);
  expect(with_.length).toBeGreaterThan(without.length + 20_000);
  expect((await request.get(`/c/${(await publish(page, { ...party(), closure: { type: "ticket" } })).id}/closure.webp`)).status()).toBe(404);
});

test("the API takes a closure, and the earlier seal still works", async ({ request }) => {
  const make = async (data: object) => {
    const r = await request.post("/api/v1/letters", { data: { lang: "es", ...data } });
    const b = await r.json();
    if (!r.ok()) return { status: r.status() } as never;
    const get = async () => (await (await request.get(`/api/v1/letters/${b.id}`, { headers: { authorization: `Bearer ${b.editKey}` } })).json()).card as Shut & { sealShape: string };
    const patch = (d: object) => request.patch(`/api/v1/letters/${b.id}`, { data: d, headers: { authorization: `Bearer ${b.editKey}` } });
    return { status: r.status(), get, patch };
  };
  expect((await (await make({ preset: "concert" })).get()).closure).toEqual({ type: "ticket" });
  const old = await make({ preset: "concert", seal: "duo:A|J", sealShape: "round" });
  expect(await old.get()).toMatchObject({ seal: "duo:A|J", sealShape: "round" });
  expect((await old.get()).closure).toBeUndefined();
  expect((await old.patch({ closure: { type: "sticker", art: { type: "emoji", emoji: "🚀" }, finish: "holo" } })).ok()).toBe(true);
  expect((await old.get()).closure).toMatchObject({ finish: "holo" });
  expect((await old.patch({ seal: "icon:crown" })).ok()).toBe(true);
  expect((await old.get()).closure).toBeUndefined();
  // only what fits on a sticker
  const art = (a: object) => make({ preset: "party", closure: { type: "sticker", art: a } });
  expect((await art({ type: "text", text: "demasiado largo" })).status).toBe(400);
  expect((await art({ type: "emoji", emoji: "<svg onload=alert(1)>" })).status).toBe(400);
  expect((await art({ type: "drawing", strokes: Array.from({ length: 41 }, () => [[0, 0], [1, 1]]) })).status).toBe(400);
  expect((await art({ type: "drawing", strokes: [[[0, 0], [9, 9]]] })).status).toBe(400);
  // letters are drawn as letters, whatever they say
  const odd = await art({ type: "text", text: "<b>&" });
  expect(odd.status).toBeLessThan(300);
});

test("a closure's photo belongs to the letter, and goes with it", async ({ page }) => {
  const up = await page.request.post("/api/upload", { multipart: { file: { name: "dot.png", mimeType: "image/png", buffer: DOT } } });
  expect(up.ok()).toBe(true);
  const { src } = await up.json();
  const { id, key } = await publish(page, sticker({ type: "image", src }));
  expect((await page.request.get(`/c/${id}/closure.webp`)).status()).toBe(200);
  expect((await page.request.delete(`/api/v1/letters/${id}`, { headers: { authorization: `Bearer ${key}` } })).ok()).toBe(true);
  expect((await page.request.get(src, { headers: { "cache-control": "no-cache" } })).status()).toBe(404);
});

test("its buttons line up: the same height side by side, the same width one under another", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  const closure = page.getByRole("button", { name: "Cierre", exact: true }).filter({ hasText: "Cierre" });
  await closure.click();
  const box = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
  if (isWide(page)) expect((await box(page.getByRole("button", { name: "Girar" }))).height).toBeCloseTo((await box(closure)).height, 0);
  const chooser = page.waitForEvent("filechooser");
  await choice(page, "Foto").click();
  await (await chooser).setFiles({ name: "dot.png", mimeType: "image/png", buffer: DOT });
  const change = panel(page).getByRole("button", { name: "Cambiar foto" });
  await expect(change).toBeEnabled();
  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  const row = await panel(page).getByRole("group", { name: "Cierre" }).getByRole("button").evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().height)));
  expect(new Set(row).size).toBe(1);
  const [a, b, c] = [await box(change), await box(panel(page).getByRole("button", { name: "Menos", exact: true })), await box(panel(page).getByRole("button", { name: "Sin cierre" }))];
  expect(b.width).toBeCloseTo(a.width, 0);
  expect(c.width).toBeCloseTo(a.width, 0);
});

test("an older page left open saves drafts without their closure, and it comes back", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await page.getByRole("button", { name: "Cierre", exact: true }).filter({ hasText: "Cierre" }).click();
  await choice(page, "Letras").click();
  const made = (await shut(page)).closure;
  expect(made).toMatchObject({ art: { text: "V" } });
  const older = (seal?: string) => page.evaluate((mark) => {
    const all = JSON.parse(localStorage.getItem("me:drafts")!);
    for (const d of all) { delete d.card.closure; if (mark) d.card.seal = mark; }
    localStorage.setItem("me:drafts", JSON.stringify(all));
  }, seal);
  const after = async () => { // any change here writes what this page holds
    await page.reload();
    if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
    await page.getByRole("button", { name: /Remitente/ }).click();
    await panel(page).getByRole("textbox").fill(`Vera ${Math.random()}`.slice(0, 12));
    return (await shut(page)).closure;
  };
  await older();
  expect(await after()).toEqual(made);
  await older("icon:crown"); // a seal chosen there is newer: it stands
  expect(await after()).toBeUndefined();
});

test("under the pointer every closure starts to give, and is whole again when it leaves", async ({ page }) => {
  test.skip(!isWide(page), "a pointer that hovers");
  const pixels = () => page.locator("main.reveal canvas, main.reveal [data-env-closure] svg").evaluateAll((all) => all.map((c) => c instanceof HTMLCanvasElement ? c.toDataURL() : c.innerHTML).join("|"));
  const hinge = () => page.locator("[data-env-hinge]").evaluate((e) => getComputedStyle(e).transform);
  const shut = [
    { closure: { type: "sticker", art: { type: "emoji", emoji: "🎈" }, finish: "vinyl" } },
    { closure: { type: "sticker", art: { type: "emoji", emoji: "🎈" }, finish: "wax" } },
    { closure: { type: "sticker", art: { type: "text", text: "AJ" }, finish: "metal" } },
    { closure: { type: "ticket" } }, { closure: { type: "zip" } }, { closure: { type: "ribbon" } }, { closure: { type: "none" } },
  ];
  for (const more of shut) {
    const { id } = await publish(page, { ...party(), ...more });
    await page.goto(`/c/${id}`);
    const back = await toBack(page);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(900);
    const [still, flat] = [await pixels(), await hinge()];
    await page.waitForTimeout(1200);
    expect(await pixels(), `${more.closure.type}: nothing moves by itself`).toBe(still);
    await back.hover();
    await expect.poll(async () => (await pixels()) !== still || (await hinge()) !== flat, { message: `${more.closure.type}: it teases` }).toBe(true);
    await page.mouse.move(2, 2);
    await expect.poll(async () => (await pixels()) === still && (await hinge()) === flat, { message: `${more.closure.type}: whole again` }).toBe(true);
  }
});
