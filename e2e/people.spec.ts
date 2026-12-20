import type { Page } from "@playwright/test";
import { axe, drafts, expect, noSideScroll, party, seed, test } from "./helpers";

/** Your people: everyone from your other letters, to pick again, and to keep tidy. */
const nameBox = (page: Page) => page.getByRole("combobox", { name: "Nombre, o pega una lista" });
const row = (page: Page, name: string) => page.locator(`[data-guest="${name}"]`);
const other = { id: "draft00002", updatedAt: 1, card: party({ heading: { text: "Cena de Navidad" } }), guests: [{ id: "mam001", name: "Mamá", phone: "+34600000011" }, { id: "pap001", name: "Papá", phone: "+34600000012" }, { id: "mar001", name: "Marta", email: "marta@example.com" }] };
async function twoLetters(page: Page, more: object = {}) {
  const id = await seed(page, more);
  await page.evaluate((o) => localStorage.setItem("me:drafts", JSON.stringify([...JSON.parse(localStorage.getItem("me:drafts")!), o])), other);
  return id;
}
const mine = async (page: Page, id: string) => (await drafts(page)).find((d) => d.id === id)!;

test("people from other letters: typed and picked from a list, or one tap on their chip", async ({ page }) => {
  const id = await twoLetters(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/edit/${id}/invite`);
  await nameBox(page).click();
  await page.keyboard.type("ma");
  const options = page.getByRole("option");
  await expect(options).toHaveText([/Mamá/, /Marta/]);
  await page.keyboard.press("ArrowDown");
  await expect(nameBox(page)).toHaveAttribute("aria-activedescendant", /.+/);
  await axe(page);
  await page.keyboard.press("Enter");
  await expect(row(page, "Mamá")).toBeVisible();
  await expect(nameBox(page)).toHaveValue("");
  await expect(nameBox(page)).toBeFocused();
  // the rest are a tap away, and whoever is on the letter is no longer offered
  await expect(page.getByRole("button", { name: "Añadir Mamá" })).toHaveCount(0);
  await page.getByRole("button", { name: "Añadir Marta" }).click();
  await expect(row(page, "Marta")).toBeVisible();
  const d = await mine(page, id);
  expect(d.guests).toMatchObject([{ name: "Mamá", phone: "+34600000011" }, { name: "Marta", email: "marta@example.com" }]);
  expect(d.guests!.map((g) => g.id)).not.toContain("mam001"); // each letter its own links
  expect(d.publishedId, "picking publishes nothing").toBeUndefined();
  await noSideScroll(page);
});

test("a name, then a phone or email, each in its own field; what was understood shows as it's typed", async ({ page }) => {
  const id = await seed(page);
  await page.goto(`/edit/${id}/invite`);
  await nameBox(page).fill("Carla");
  await page.getByRole("textbox", { name: "Teléfono o email" }).fill("600 000 099");
  await expect(page.locator("[data-understood]")).toContainText("Carla · +34600000099");
  await page.keyboard.press("Enter");
  await expect(row(page, "Carla")).toBeVisible();
  // or everything in the first one, the way people write it
  await nameBox(page).fill("Leo, leo@example.com");
  await expect(page.locator("[data-understood]")).toContainText("Leo · leo@example.com");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  expect((await mine(page, id)).guests).toMatchObject([{ name: "Carla", phone: "+34600000099" }, { name: "Leo", email: "leo@example.com" }]);
  // a pasted list still goes in whole, from either field
  await page.getByRole("textbox", { name: "Teléfono o email" }).focus();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "Hugo, hugo@example.com\nNora 600 000 100");
    document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText("2 personas añadidas.")).toBeVisible();
  // and everyone added is there for the next letter
  const people = await page.evaluate(() => JSON.parse(localStorage.getItem("me:people")!).people.map((p: { name: string }) => p.name).sort());
  expect(people).toEqual(["Carla", "Hugo", "Leo", "Nora"]);
});

test("your people: fix a name, take someone off and put them back, add someone new", async ({ page }) => {
  const id = await twoLetters(page);
  await page.goto(`/edit/${id}/invite`);
  await page.getByRole("button", { name: "Tu gente", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Tu gente/ });
  await expect(dialog).toContainText("3 personas");
  await axe(page);
  const mama = dialog.locator('[data-person="Mamá"]');
  await mama.getByRole("textbox", { name: "Nombre del invitado" }).fill("Mamá Carmen");
  await dialog.getByRole("button", { name: "Borrar · Papá" }).click();
  await expect(dialog.locator('[data-person="Papá"]')).toHaveCount(0);
  await dialog.getByRole("button", { name: "Deshacer" }).click();
  await expect(dialog.locator('[data-person="Papá"]')).toBeVisible();
  await dialog.getByRole("button", { name: "Borrar · Marta" }).click();
  await dialog.getByRole("combobox").fill("Tía Rosa");
  await dialog.getByRole("textbox", { name: "Teléfono o email" }).first().fill("rosa@example.com");
  await page.keyboard.press("Enter");
  await expect(dialog.locator('[data-person="Tía Rosa"]')).toBeVisible();
  await noSideScroll(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  // what's offered on the letter follows
  await expect(page.getByRole("button", { name: "Añadir Mamá Carmen" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Añadir Marta" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Añadir Tía Rosa" })).toBeVisible();
  // letters keep their own guests
  expect((await mine(page, "draft00002")).guests!.map((g) => g.name)).toEqual(["Mamá", "Papá", "Marta"]);
});

test("sent: the name is struck through, still readable, and the words beside it say so", async ({ page }) => {
  const id = await seed(page, { guests: [{ id: "luc001", name: "Lucía", phone: "+34600000001" }, { id: "tom001", name: "Tom" }], sent: { luc001: Date.now() }, how: { luc001: "chat" } });
  await page.goto(`/edit/${id}/invite`);
  const lucia = row(page, "Lucía").locator("[data-sent]");
  await expect(lucia).toHaveText("Lucía");
  expect(await lucia.evaluate((e) => getComputedStyle(e).textDecorationLine)).toBe("line-through");
  await expect(row(page, "Lucía").getByText("Chat abierto")).toBeVisible();
  await expect(row(page, "Tom").locator("[data-sent]")).toHaveCount(0);
  await axe(page);
});

test("your people from the home, without opening a letter", async ({ page }) => {
  await twoLetters(page);
  await page.goto("/es");
  const open = page.locator("#yours").getByRole("button", { name: /Tu gente/ });
  await expect(open).toContainText("(3)");
  await open.click();
  const dialog = page.getByRole("dialog", { name: /Tu gente/ });
  await expect(dialog.locator('[data-person="Marta"]')).toBeVisible();
  await axe(page);
  await dialog.getByRole("button", { name: "Borrar · Marta" }).click();
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(open).toContainText("(2)");
  await expect(open).toBeFocused();
  await noSideScroll(page);
});
