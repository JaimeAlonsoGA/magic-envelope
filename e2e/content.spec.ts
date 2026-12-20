import { clipboard, expect, noSideScroll, openEnvelope, panel, party, publish, seed, test } from "./helpers";
import type { Page } from "@playwright/test";

/** What goes inside a letter beyond words: bold, a signature signed by hand, a video and a surprise. */

const surprise = { id: "b-gift", type: "surprise", content: "code", code: "BIENVENIDA20", href: "", src: "", text: "20 % en tu próxima compra" };
const video = { id: "b-video", type: "video", src: "https://youtu.be/aqz-KE-bpKQ", autoplay: false };
const rich = () => {
  const c = party({ text: { text: "Ven a **celebrarlo** conmigo.", align: "center" }, signature: { text: "Vera", hand: true, line: true, name: "Vera Ruiz" } });
  return { ...c, blocks: [...c.blocks.slice(0, 2), video, surprise, ...c.blocks.slice(2)] };
};

/** The editor's panel for a block, opened from the letter. */
async function select(page: Page, name: string) {
  await page.locator(".print-card [role=button]").filter({ has: page.locator(`.sr-only:text-is("${name}")`) }).first().click();
  return panel(page);
}

test("bold: chosen words get bolder with B, on the letter and in its image", async ({ page }) => {
  await seed(page);
  await page.goto("/edit/draft00001");
  const p = await select(page, "Texto");
  const field = p.getByRole("textbox", { name: /escribe algo/i });
  await field.fill("Ven a celebrarlo.");
  await field.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(6, 16));
  await p.getByRole("button", { name: "Negrita" }).click();
  await expect(field).toHaveValue("Ven a **celebrarlo**.");
  await expect(page.locator(".print-card strong")).toHaveText("celebrarlo");
  // and the image the server draws reads the same page
  const { id } = await publish(page, rich());
  await page.goto(`/render/${id}`);
  await expect(page.locator("#letter strong")).toHaveText("celebrarlo");
  await expect(page.locator("#letter")).not.toContainText("**");
});

test("a signature is signed by hand; a line and a printed name are under More", async ({ page }) => {
  await seed(page, { card: party({ signature: { text: "Vera", hand: true } }) });
  await page.goto("/edit/draft00001");
  const p = await select(page, "Firma");
  await expect(p.getByRole("checkbox", { name: "Línea debajo" })).toBeHidden();
  await p.getByRole("button", { name: "Más" }).click();
  await expect(p.getByRole("button", { name: "Menos" })).toBeVisible();
  await p.getByText("Línea debajo").click();
  await p.getByRole("textbox", { name: "Nombre debajo" }).fill("Vera Ruiz");
  const sign = page.locator(".print-card [data-signature]");
  await expect(sign).toContainText("Vera Ruiz");
  expect(await sign.locator("p").first().evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Saint Delafield|Dafoe|Homemade/i);
});

test("a letter from before keeps its plain signature", async ({ page }) => {
  const { id } = await publish(page, party()); // signature without hand
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await expect(page.locator("[data-signature]")).toHaveCount(0);
  await expect(page.locator(".print-card").getByText("Vera", { exact: true })).toBeVisible();
});

test("a surprise stays wrapped until the guest opens it, then copies its code", async ({ page }) => {
  const { id } = await publish(page, rich(), [{ id: "leo001", name: "Leo" }]);
  await page.goto(`/c/${id}?g=leo001`);
  await openEnvelope(page);
  await expect(page.getByText("BIENVENIDA20")).toHaveCount(0);
  // no words asking for a tap: the box moves now and then by itself
  await expect(page.locator("[data-surprise]")).not.toContainText(/toca/i);
  expect(await page.locator("[data-surprise] svg").evaluate((e) => getComputedStyle(e).animationName)).toBe("gift-nudge");
  await page.getByRole("button", { name: "Abrir tu sorpresa" }).click();
  await expect(page.locator("[data-code]")).toHaveText("BIENVENIDA20");
  await expect(page.getByText("20 % en tu próxima compra")).toBeVisible();
  await page.getByRole("button", { name: "Copiar código" }).click();
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  expect(await clipboard(page)).toBe("BIENVENIDA20");
  await noSideScroll(page);
  // in the image it stays wrapped
  await page.goto(`/render/${id}`);
  await expect(page.locator("[data-surprise=flat]")).toBeVisible();
  await expect(page.locator("#letter")).not.toContainText("BIENVENIDA20");
});

test("a video waits for a tap, and loads its player only then; in the image it's its still", async ({ page }) => {
  const { id } = await publish(page, rich());
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  const box = page.locator("[data-video=youtube]");
  await expect(box.locator("iframe")).toHaveCount(0);
  await box.getByRole("button", { name: "Reproducir el vídeo" }).click();
  await expect(box.locator("iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/aqz-KE-bpKQ/);
  await page.goto(`/render/${id}`);
  await expect(page.locator("[data-video=flat] img")).toHaveCount(1);
});

test("autoplay waits for a tap when the guest asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const c = rich();
  const { id } = await publish(page, { ...c, blocks: c.blocks.map((b) => (b.type === "video" ? { ...b, autoplay: true } : b)) });
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await expect(page.locator("[data-video=youtube] iframe")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reproducir el vídeo" })).toBeVisible();
  // and the present keeps still
  expect(await page.locator("[data-surprise] svg").evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
});

test("the surprise can be any emoji instead of the gift, picked in its panel", async ({ page }) => {
  const c = rich();
  const { id } = await publish(page, { ...c, blocks: c.blocks.map((b) => (b.type === "surprise" ? { ...b, icon: "🎟️" } : b)) });
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  const box = page.locator("[data-surprise]");
  await expect(box.locator("[data-icon='🎟️']")).toBeVisible();
  await expect(box.locator("svg")).toHaveCount(0);
  await page.getByRole("button", { name: "Abrir tu sorpresa" }).click();
  await expect(page.locator("[data-code]")).toHaveText("BIENVENIDA20");
  // in the editor: a few to choose from, the gift first, and any other emoji under More
  await seed(page, { card: rich() });
  await page.goto("/edit/draft00001");
  const p = await select(page, "Sorpresa");
  const icons = p.getByRole("radiogroup", { name: "Icono" });
  await expect(icons.getByRole("radio", { name: "Regalo" })).toHaveAttribute("aria-checked", "true");
  await icons.getByRole("radio", { name: "⭐" }).click();
  await expect(page.locator(".print-card [data-icon='⭐']")).toBeVisible();
  await p.getByRole("button", { name: "Más", exact: true }).last().click();
  await p.getByRole("textbox", { name: "Cualquier emoji" }).fill("🦄");
  await expect(page.locator(".print-card [data-icon='🦄']")).toBeVisible();
  await icons.getByRole("radio", { name: "Regalo" }).click();
  await expect(page.locator(".print-card [data-surprise] svg")).toHaveCount(1);
});

test("a video that plays by itself shows only a small speaker, which turns the sound on and off", async ({ page }) => {
  const c = rich();
  const { id } = await publish(page, { ...c, blocks: c.blocks.map((b) => (b.type === "video" ? { ...b, autoplay: true } : b)) });
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  const box = page.locator("[data-video=youtube]");
  await expect(box.locator("iframe")).toHaveAttribute("src", /autoplay=1&mute=1.*controls=0/);
  await expect(box.getByRole("button")).toHaveCount(1);
  const sound = box.getByRole("button", { name: "Activar el sonido" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  expect((await sound.locator("span").boundingBox())!.width).toBeLessThanOrEqual(34);
  await sound.click();
  await expect(box.getByRole("button", { name: "Quitar el sonido" })).toHaveAttribute("aria-pressed", "true");
  await box.getByRole("button", { name: "Quitar el sonido" }).click();
  await expect(box.getByRole("button", { name: "Activar el sonido" })).toBeVisible();
});

test("video and surprise are in the Add panel; a surprise asks what's inside", async ({ page }) => {
  await seed(page);
  await page.goto("/edit/draft00001");
  await page.getByRole("navigation", { name: "Herramientas" }).getByRole("button", { name: "Añadir", exact: true }).click();
  const p = panel(page);
  await p.getByRole("button", { name: "Más", exact: true }).click();
  await expect(p.locator("[data-group=more]").getByRole("button", { name: "Vídeo" })).toBeVisible();
  await p.locator("[data-group=more]").getByRole("button", { name: "Sorpresa" }).click();
  await expect(p.getByRole("radiogroup", { name: "Dentro" })).toBeVisible();
  await p.getByRole("textbox", { name: "Código" }).fill("REGALO");
  await expect(page.locator(".print-card [data-surprise]")).toBeVisible();
});

test("the preview tries answering and sends nothing: no answer, note or letter leaves it", async ({ page }) => {
  const card = party();
  const { id, key } = await publish(page, { ...card, blocks: [...card.blocks, { id: "b-reply", type: "reply" }] }, [{ id: "leo001", name: "Leo" }]);
  await seed(page, { card: { ...card, blocks: [...card.blocks, { id: "b-reply", type: "reply" }] }, publishedId: id, editKey: key, guests: [{ id: "leo001", name: "Leo" }] });
  const out: string[] = [];
  page.on("request", (r) => { if (/\/api\/(rsvp|reply|opened)/.test(r.url())) out.push(`${r.method()} ${r.url()}`); });
  await page.goto("/edit/draft00001/preview");
  await openEnvelope(page);
  await page.getByRole("button", { name: "Allí estaré" }).click();
  await expect(page.getByText("Vista previa: no se guarda nada.")).toBeVisible();
  await page.getByRole("button", { name: "Añadir una nota" }).click();
  await page.getByLabel("Tu nota").fill("Prueba");
  await page.getByRole("button", { name: "Enviar la nota" }).click();
  await expect(page.getByText("Prueba")).toBeVisible();
  await page.getByRole("button", { name: "Responder" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox").first().fill("Hola");
  await dialog.getByRole("textbox", { name: "Tu nombre" }).fill("Yo");
  await dialog.getByRole("button", { name: "Cerrar el sobre" }).click();
  await dialog.getByRole("button", { name: "Enviar" }).click();
  await expect(dialog.getByText("Vista previa: no se ha enviado nada.")).toBeVisible();
  expect(out).toEqual([]);
});

test("a song can play only its chorus: a switch, then from and to; the guest's player keeps to it", async ({ page }) => {
  const song = { id: "b-music", type: "music", href: "" };
  const c = party();
  await seed(page, { card: { ...c, blocks: [...c.blocks.slice(0, 2), song, ...c.blocks.slice(2)] } });
  await page.goto("/edit/draft00001");
  const p = await select(page, "Música");
  const link = p.getByRole("textbox", { name: /enlace/i });
  // a SoundCloud link can't: the writer is told what can, and nothing else shows
  await link.fill("https://soundcloud.com/forss/flickermood");
  await expect(p.getByText("Para poner solo una parte, usa un enlace de YouTube o de una canción de Spotify.")).toBeVisible();
  await expect(p.getByRole("checkbox", { name: "Solo una parte" })).toHaveCount(0);
  // a Spotify song can, and the writer is told who hears only Spotify's preview
  await link.fill("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC");
  await p.getByText("Solo una parte", { exact: true }).click();
  await expect(p.getByRole("textbox", { name: "Hasta" })).toHaveValue("0:30");
  await expect(p.getByText("Quien no tenga sesión en Spotify oirá su avance de 30 s.")).toBeVisible();
  await expect(page.locator(".print-card [data-spotify-clip]")).toBeVisible();
  // a YouTube link shared "from 0:43" starts there, for 30 seconds
  await link.fill("https://youtu.be/dQw4w9WgXcQ?t=43");
  await expect(p.getByRole("checkbox", { name: "Solo una parte" })).toBeChecked();
  await expect(p.getByRole("textbox", { name: "Desde" })).toHaveValue("0:43");
  await expect(p.getByRole("textbox", { name: "Hasta" })).toHaveValue("1:13");
  await expect(page.locator(".print-card iframe")).toHaveAttribute("src", /embed\/dQw4w9WgXcQ\?start=43&end=73$/);
  // moving the start keeps the length
  await p.getByRole("textbox", { name: "Desde" }).fill("1:00");
  await expect(p.getByRole("textbox", { name: "Hasta" })).toHaveValue("1:30");
  await p.getByRole("textbox", { name: "Hasta" }).fill("0:50");
  await expect(p.getByText("Termina antes de empezar")).toBeVisible();
  await p.getByRole("textbox", { name: "Hasta" }).fill("1:20");
  await expect(page.locator(".print-card iframe")).toHaveAttribute("src", /\?start=60&end=80$/);
  // off: the whole song again
  await p.getByText("Solo una parte", { exact: true }).click();
  await expect(p.getByRole("textbox", { name: "Desde" })).toHaveCount(0);
  await expect(page.locator(".print-card iframe")).toHaveAttribute("src", /embed\/dQw4w9WgXcQ$/);
  // what the guest gets
  const { id } = await publish(page, { ...c, blocks: [...c.blocks.slice(0, 2), { ...song, href: "https://youtu.be/dQw4w9WgXcQ", start: 43, end: 73 }, ...c.blocks.slice(2)] });
  await page.goto(`/c/${id}`);
  await openEnvelope(page);
  await expect(page.locator(".print-card iframe")).toHaveAttribute("src", /\?start=43&end=73$/);
  await noSideScroll(page);
});
