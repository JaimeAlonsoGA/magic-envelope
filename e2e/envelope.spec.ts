import type { Page } from "@playwright/test";
import { APART, EDGE, backdrop } from "../src/lib/backdrop";
import { contrast, luminance } from "../src/lib/color";
import { STYLE_IDS, resolveStyle } from "../src/lib/styles";
import { drafts, expect, isWide, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";

const HINTS = /Toca para|Tap to|Touchez pour|Toque para|Tocca per|Zum Umdrehen|Antippen/i;
const sealed = (page: Page) => page.locator("main.reveal [role=button]").first();

test("nothing says tap: the envelope invites it, by pointer and by keyboard", async ({ page }) => {
  for (const lang of ["es", "en", "fr", "pt", "it", "de"]) {
    const { id } = await publish(page, { ...party(), lang });
    await page.goto(`/c/${id}`);
    await expect(sealed(page)).toHaveAccessibleName(/\S/);
    expect(await page.locator("body").innerText()).not.toMatch(HINTS);
  }
  const { id } = await publish(page, { ...party(), closure: { type: "none" } });
  await page.goto(`/c/${id}`);
  await expect(sealed(page)).toHaveCSS("cursor", "pointer");
  // it lies still: nothing moves as it appears, nor under the pointer
  const moving = () => sealed(page).evaluate((e) => e.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
  await page.waitForTimeout(2500);
  expect(await moving()).toBe(0);
  const box = (await sealed(page).boundingBox())!;
  await sealed(page).hover();
  await page.waitForTimeout(400);
  expect(await sealed(page).boundingBox()).toEqual(box);
  await sealed(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Abrir/ })).toBeFocused();
  expect(await page.locator("body").innerText()).not.toMatch(HINTS);
  // turned over with the keyboard, with nothing to close it, its flap lifts a little (what a closure does is in closure.spec.ts)
  const ajar = () => page.locator("[data-env-hinge]").evaluate((e) => Math.abs(new DOMMatrix(getComputedStyle(e).transform).m23));
  await expect.poll(ajar, { timeout: 5000 }).toBeGreaterThan(0.2);
  await page.keyboard.press("Enter");
  await expect(page.locator("main.reveal > [inert]")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("with reduced motion the same signs are there, still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { id } = await publish(page, party());
  await page.goto(`/c/${id}`);
  const at = () => sealed(page).boundingBox();
  const was = await at();
  await page.waitForTimeout(2500);
  expect(await at()).toEqual(was);
  await openEnvelope(page);
});

/** Deep always. What doesn't part from it by itself has a lit edge that does. */
function seen(name: string, s: { paper: string; envelope: string }, b: ReturnType<typeof backdrop>) {
  expect(luminance(b.color), `${name}: deep`).toBeLessThan(0.02);
  for (const [what, of, rim] of [["letter", s.paper, b.rim.letter], ["envelope", s.envelope, b.rim.envelope]] as const) {
    if (rim) expect(contrast(rim, of), `${name}: ${what}'s edge`).toBeGreaterThanOrEqual(EDGE);
    else for (const c of [b.color, b.glow]) expect(contrast(c, of), `${name}: ${what}`).toBeGreaterThanOrEqual(APART);
  }
  for (const c of [b.color, b.glow]) expect(contrast(c, b.ink), `${name}: text`).toBeGreaterThanOrEqual(4.5);
}

test("what is behind parts from the paper and the envelope in every style, and can be written on", () => {
  for (const id of STYLE_IDS) {
    const s = resolveStyle(id), b = backdrop(s);
    seen(id, s, b);
  }
  // an envelope of any colour, from near-black to white, round a pale letter and a dark one
  for (const envelope of ["#0b0b0c", "#000000", "#3a0d12", "#12351f", "#1f2a6b", "#7a7a7a", "#c02030", "#f0d020", "#ffffff"])
    for (const id of ["parchment", "midnight", "launch"] as const) {
      const s = resolveStyle(id, { envelope });
      seen(`${id} in ${envelope}`, s, backdrop(s));
    }
});

test("the background is the invitation's own and doesn't change when it opens, nor does the letter move", async ({ page }) => {
  for (const style of ["midnight", "confetti"] as const) {
    const { id } = await publish(page, { ...party(), style });
    await page.goto(`/c/${id}`);
    const { color } = backdrop(resolveStyle(style));
    await expect(page.locator("meta[name=theme-color]")).toHaveAttribute("content", color);
    const look = () => page.locator("[data-backdrop]").evaluate((e) => [getComputedStyle(e).backgroundImage, JSON.stringify(e.getBoundingClientRect()), getComputedStyle(document.body).backgroundColor]);
    const before = await look();
    await openEnvelope(page);
    expect(await look()).toEqual(before);
    await noSideScroll(page);
  }
});

test("one preview, beside Invite, while editing and while inviting", async ({ page }) => {
  const id = await seed(page);
  for (const path of ["", "/invite"]) {
    await page.goto(`/edit/${id}${path}`);
    const eye = page.getByRole("link", { name: "Vista previa" });
    await expect(eye).toHaveCount(1);
    const other = page.locator("header").getByRole("link", { name: path ? "Editar" : "Invitar" });
    const [a, b] = [(await eye.boundingBox())!, (await other.boundingBox())!];
    expect(a.y).toBeCloseTo(b.y, 0);
    expect(b.x - (a.x + a.width)).toBeGreaterThanOrEqual(0);
    expect(b.x - (a.x + a.width)).toBeLessThan(16);
    await noSideScroll(page);
  }
  await page.getByRole("link", { name: "Vista previa" }).click();
  await page.waitForURL(/\/preview$/);
  await expect(page.locator("[data-backdrop]")).toBeVisible();
});

test("who it's for is written on the envelope, and a guest's link says their name", async ({ page }) => {
  await page.goto("/new?kind=event&style=minimal&lang=es");
  await page.waitForURL(/\/edit\//);
  const id = page.url().split("/edit/")[1];
  if (!isWide(page)) await page.getByRole("button", { name: "Sobre", exact: true }).click();
  const line = page.getByRole("textbox", { name: "Destinatario" });
  await expect(line).toHaveValue("Para: todos");
  await line.fill("Para: la pandilla");
  await expect(line).toBeFocused(); // its options come up without taking the cursor
  await expect(panel(page).getByText("Grande", { exact: true })).toBeVisible();
  expect((await drafts(page))[0].card).toMatchObject({ recipient: "Para: la pandilla" });

  await page.goto(`/edit/${id}/invite`);
  await panel(page).getByRole("button", { name: "Más", exact: true }).click();
  await expect(panel(page).getByText("Sin nombre, el sobre dice")).toHaveCount(0);

  const card = (await drafts(page))[0].card;
  const r = await publish(page, card, [{ id: "leo001", name: "Leo" }]);
  await page.goto(`/c/${r.id}`);
  await expect(sealed(page)).toContainText("Para: la pandilla");
  await page.goto(`/c/${r.id}?g=leo001`);
  await expect(sealed(page)).toContainText("Leo");
  await expect(sealed(page)).not.toContainText("pandilla");
});

test("envelopes written before still say what they said", async ({ page }) => {
  const guests = [{ id: "leo001", name: "Leo" }];
  const envelope = (text: string) => ({ blocks: { "front-center": { id: "front-center", type: "heading", text, size: "md", italic: false } } });
  const says = async (card: object, all: string, guest: string) => {
    const r = await publish(page, { ...party(), ...card }, guests);
    await page.goto(`/c/${r.id}`);
    await expect(sealed(page)).toContainText(all);
    await page.goto(`/c/${r.id}?g=leo001`);
    await expect(sealed(page)).toContainText(guest);
  };
  await says({}, "Querido Invitado", "Leo");
  await says({ nameFallback: "Familia Ruiz" }, "Familia Ruiz", "Leo");
  await says({ envelope: envelope("Para {name}") }, "Para Querido Invitado", "Para Leo");
  await says({ envelope: envelope("Casa Ruiz") }, "Casa Ruiz", "Casa Ruiz");
});

test("on paper the sheet has square corners and no background of ours", async ({ page }) => {
  // macOS draws patterns and gradients at the wrong size inside a rounded clip
  const { id } = await publish(page, { ...party(), style: "confetti" });
  await page.addInitScript(() => { window.print = () => {}; });
  await page.goto(`/c/${id}?print=1`);
  const sheet = page.locator("main .print-card").first();
  await expect(sheet).not.toHaveCSS("border-radius", "0px");
  await page.emulateMedia({ media: "print" });
  await expect(sheet).toHaveCSS("border-radius", "0px");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toBe("none");
});

test("a dark envelope and its letter have a lit edge, and a link's preview says who it's for, not what to tap", async ({ page }) => {
  const { rim } = backdrop(resolveStyle("midnight"));
  const { id } = await publish(page, { ...party(), style: "midnight", recipient: "Para: todos" });
  await page.goto(`/c/${id}`);
  await expect(page.locator("meta[property='og:description']")).toHaveAttribute("content", "✉ Para: todos");
  const at = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).boxShadow);
  const hex = (shadow: string) => "#" + shadow.match(/rgb\((\d+), (\d+), (\d+)\) 0px 0px 0px 1px(?! inset)/)!.slice(1).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
  expect(hex(await at("main.reveal [data-face]"))).toBe(rim.envelope);
  await openEnvelope(page);
  expect(hex(await at("main.reveal .print-card"))).toBe(rim.letter);
});
