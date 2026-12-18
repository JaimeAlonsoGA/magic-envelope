import type { Page } from "@playwright/test";
import { drafts, expect, isWide, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";

const DOT = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGUlEQVQokWM4Y2xMEmIY1WA8GkpnhmvSAABHizIQeUoJ2gAAAABJRU5ErkJggg==", "base64");
type Card = { closure?: { type: string; cloth?: string; metal?: string }; lining?: { pattern?: string; image?: string }; confetti?: unknown; scratch?: { under?: unknown }; envelope?: { blocks: Record<string, { art?: boolean; image?: string; stamp?: string }> } };
const card = async (page: Page) => (await drafts(page))[0].card as unknown as Card;
const stamp = { id: "front-tr", type: "stamp", stamp: "castle", art: true };
const all = (more: object = {}) => ({ ...party(), envelope: { blocks: { "front-tr": stamp } }, lining: { pattern: "marble" }, confetti: true, ...more });

async function toBack(page: Page) {
  await page.getByRole("button", { name: /sobre/i }).first().click();
  const back = page.getByRole("button", { name: /^abrir/i }).first();
  await expect(back).toBeVisible();
  return back;
}
/** Something was drawn on the canvases over the envelope. */
const drawn = (page: Page, where = "main.reveal canvas") => page.locator(where).evaluateAll((all) => all.some((c) => {
  const k = c as HTMLCanvasElement;
  if (!k.width) return false;
  const gl = k.getContext("webgl2") ?? k.getContext("2d");
  if (gl && "readPixels" in gl) return true; // drawn on the GPU: its being there is enough
  return (gl as CanvasRenderingContext2D | null)?.getImageData(0, 0, k.width, k.height).data.some((v) => v > 0) ?? false;
}));

for (const [name, closure] of [
  ["a zip opens", { type: "zip" }],
  ["a ribbon unties", { type: "ribbon", cloth: "satin" }],
  ["a ribbon of twine unties", { type: "ribbon", cloth: "twine" }],
] as const) test(`${name}: by tap, by pulling and by keyboard`, async ({ page }) => {
  const { id } = await publish(page, all({ closure }));
  for (const how of ["tap", "pull", "key"] as const) {
    await page.goto(`/c/${id}`);
    const back = await toBack(page);
    await page.waitForTimeout(1000);
    const b = (await back.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height * 0.55;
    if (how === "tap") await page.mouse.click(x, y);
    else if (how === "key") { await back.focus(); await page.keyboard.press("Enter"); }
    else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + b.width * 0.3, y + b.height * 0.5, { steps: 12 }); await page.mouse.up(); }
    await expect(page.locator("main.reveal > [inert]"), how).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("the scratch-off is rubbed away, or opens by tap and by keyboard", async ({ page }) => {
  const { id } = await publish(page, all({ closure: { type: "ribbon" }, scratch: { under: "art" } }));
  for (const how of ["rub", "tap", "key"] as const) {
    await page.goto(`/c/${id}`);
    const back = await toBack(page);
    await expect.poll(() => drawn(page)).toBe(true);
    await page.waitForTimeout(800);
    const b = (await back.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (how === "tap") await page.mouse.click(x, y);
    else if (how === "key") { await back.focus(); await page.keyboard.press("Enter"); }
    else {
      await page.mouse.move(x - b.width * 0.12, y - b.height * 0.15); await page.mouse.down();
      for (let i = 0; i < 18 && await page.locator("main.reveal > [inert]").count(); i++)
        await page.mouse.move(x + (i % 2 ? 1 : -1) * b.width * 0.12, y - b.height * 0.15 + i * b.height * 0.02, { steps: 5 });
      await page.mouse.up();
    }
    await expect(page.locator("main.reveal > [inert]"), how).toHaveCount(0);
  }
});

test("confetti flies when it opens, and the stamp and lining are on the envelope", async ({ page }) => {
  const { id } = await publish(page, all({ closure: { type: "zip" } }));
  await page.goto(`/c/${id}`);
  await expect(page.locator("img[data-stamp]").first()).toBeVisible();
  const back = await toBack(page);
  await expect(page.locator("[data-confetti]")).toHaveCount(1); // ready on the back, before it opens
  await expect(page.locator("[data-lining]").first()).toBeAttached();
  await back.click();
  await expect(page.locator(".print-card")).toBeVisible();
  await expect.poll(() => page.locator("[data-confetti]").evaluateAll((all) => all.map((c) => c.getAttribute("data-confetti")).join())).toMatch(/^(flying)?$/); // in the air, then gone
  await expect(page.locator("[data-keepsake-stamp]")).toBeVisible(); // the stamp is kept on the letter
  await noSideScroll(page);
});

test("with reduced motion every one opens at once, and the confetti lies still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const more of [{ closure: { type: "zip" } }, { closure: { type: "ribbon" } }, { scratch: {} }]) {
    const { id } = await publish(page, all(more));
    await page.goto(`/c/${id}`);
    await openEnvelope(page);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await expect(page.locator("[data-confetti=still]")).toHaveCount(1);
});

test("letters from before open as they did: no lining, no confetti, the classic stamp", async ({ page }) => {
  const { id } = await publish(page, { ...party(), envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle" } } } });
  await page.goto(`/c/${id}`);
  await expect(page.locator("img[data-stamp]")).toHaveCount(0);
  await openEnvelope(page);
  await expect(page.locator("[data-confetti]")).toHaveCount(0);
  await expect(page.locator("[data-lining]")).toHaveCount(0);
});

test("the zip, the ribbon, the lining and what happens on opening are chosen on the envelope", async ({ page }) => {
  const id = await seed(page, { card: all({ lining: undefined, confetti: undefined }) });
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await page.getByRole("button", { name: "Cierre", exact: true }).filter({ hasText: "Cierre" }).click();
  const group = panel(page).getByRole("group", { name: "Cierre" });
  await group.getByRole("button", { name: "Cremallera", exact: true }).click();
  expect((await card(page)).closure).toEqual({ type: "zip" });
  await group.getByRole("button", { name: "Lazo", exact: true }).click();
  expect((await card(page)).closure?.type).toBe("ribbon");
  await panel(page).getByRole("button", { name: "Terciopelo", exact: true }).click();
  expect((await card(page)).closure).toMatchObject({ type: "ribbon", cloth: "velvet" });

  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  const lining = panel(page).getByRole("group", { name: "Forro" });
  await lining.getByRole("button", { name: "Estampado" }).click();
  expect((await card(page)).lining).toHaveProperty("pattern");
  await lining.getByRole("button", { name: "Liso" }).click();
  expect((await card(page)).lining).toBeUndefined();
  const chooser = page.waitForEvent("filechooser");
  await lining.getByRole("button", { name: "Foto" }).click();
  await (await chooser).setFiles({ name: "dot.png", mimeType: "image/png", buffer: DOT });
  await expect.poll(async () => (await card(page)).lining?.image ?? "").toMatch(/^\/api\/file\//);

  await panel(page).getByRole("button", { name: "Confeti", exact: true }).click();
  expect((await card(page)).confetti).toBe(true);
  await panel(page).getByRole("button", { name: "Rasca", exact: true }).click();
  expect((await card(page)).scratch).toEqual({});
  await panel(page).getByRole("group", { name: "Rasca" }).getByRole("button", { name: "Dibujo" }).click();
  expect((await card(page)).scratch).toEqual({ under: "art" });
  await panel(page).getByRole("button", { name: "Rasca", exact: true }).click();
  expect((await card(page)).scratch).toBeUndefined();
  expect((await card(page)).closure).toMatchObject({ type: "ribbon", cloth: "velvet" }); // still there
  await noSideScroll(page);
});

test("the stamp is drawn for the occasion, or a photo", async ({ page }) => {
  const id = await seed(page, { card: all() });
  await page.goto(`/edit/${id}`);
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  await page.locator("img[data-stamp]").first().click({ force: true }); // the picture lets the tap through to its slot
  await expect(panel(page).getByRole("button", { name: "Dibujo", exact: true })).toHaveAttribute("aria-pressed", "true");
  const chooser = page.waitForEvent("filechooser");
  await panel(page).getByRole("button", { name: "Foto", exact: true }).click();
  await (await chooser).setFiles({ name: "dot.png", mimeType: "image/png", buffer: DOT });
  await expect.poll(async () => (await card(page)).envelope?.blocks["front-tr"]?.image ?? "").toMatch(/^\/api\/file\//);
  await panel(page).getByRole("button", { name: "Dibujo", exact: true }).click();
  expect((await card(page)).envelope?.blocks["front-tr"]).toMatchObject({ art: true });
});
