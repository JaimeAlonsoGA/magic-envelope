import sharp from "sharp";
import { drafts, expect, openEnvelope, panel, party, publish, seed, test } from "./helpers";

/** A photo standing up, with someone up and to the left on a plain sky. */
const portrait = () =>
  sharp({ create: { width: 600, height: 800, channels: 3, background: "#9cc8ec" } })
    .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="180"><ellipse cx="70" cy="90" rx="60" ry="80" fill="#eebd9a"/><circle cx="48" cy="80" r="8" fill="#222"/><circle cx="92" cy="80" r="8" fill="#222"/></svg>'), left: 90, top: 140 }])
    .jpeg().toBuffer();

const image = (page: Parameters<typeof drafts>[0]) => drafts(page).then((d) => d[0].card.blocks.find((b) => b.type === "image") as Record<string, unknown>);

test("a photo comes framed, is framed by hand, and the guest sees it framed", async ({ page }) => {
  const card = party();
  card.blocks.splice(1, 0, { id: "b-img", type: "image", src: "", shape: "wide" } as never);
  const id = await seed(page, { card });
  await page.goto(`/edit/${id}`);
  await page.locator("[aria-labelledby^=b-img]").click();
  const chooser = page.waitForEvent("filechooser");
  await panel(page).getByRole("button", { name: "Fotos" }).click();
  await (await chooser).setFiles({ name: "us.jpg", mimeType: "image/jpeg", buffer: await portrait() });

  // standing up, it stands up, held where the face is
  await expect.poll(async () => (await image(page))?.shape).toBe("tall");
  const got = await image(page);
  expect((got.focus as { x: number }).x).toBeLessThan(50);

  await panel(page).getByRole("button", { name: "Encuadrar" }).last().click();
  const frame = panel(page).getByRole("application", { name: "Encuadrar" });
  await expect(frame).toBeVisible();
  // what ends it is in sight without scrolling, even in a phone's sheet
  for (const name of ["Restablecer", "Listo"]) await expect(panel(page).getByRole("button", { name }).last()).toBeInViewport({ ratio: 1 });
  await panel(page).getByRole("radio", { name: "Redonda" }).click();
  await frame.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  await panel(page).getByRole("slider", { name: "Zoom" }).fill("2");
  await panel(page).getByRole("radio", { name: "Pequeño" }).click();
  await expect.poll(async () => { const b = await image(page); return [b.shape, b.size, b.zoom]; }).toEqual(["round", "s", 2]);
  const framed = await image(page);
  expect((framed.focus as { y: number }).y).toBeGreaterThan((got.focus as { y: number }).y);
  await panel(page).getByRole("button", { name: "Listo" }).last().click();
  await expect(frame).toHaveCount(0);

  // the letter shows it as framed, and so does the guest's page
  const style = (img: ReturnType<typeof page.locator>) => img.evaluate((e) => [e.style.objectPosition, e.style.transform]);
  const { x, y } = framed.focus as { x: number; y: number };
  await expect.poll(() => style(page.locator("main [data-photo] img").first())).toEqual([`${x}% ${y}%`, "scale(2)"]);
  const { id: published } = await publish(page, (await drafts(page))[0].card);
  await page.goto(`/c/${published}`);
  await openEnvelope(page);
  const shown = page.locator(".print-card [data-photo]");
  await expect(shown).toHaveClass(/rounded-full/);
  await expect(shown).toHaveClass(/w-32/);
  expect(await style(shown.locator("img"))).toEqual([`${x}% ${y}%`, "scale(2)"]);
});
