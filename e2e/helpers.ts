import { expect, test as base, type Page } from "@playwright/test";

/** Each test comes from its own address, so the API's hourly limits never mix them up. */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    const n = () => Math.floor(Math.random() * 254) + 1;
    await provide({ "x-forwarded-for": `10.${n()}.${n()}.${n()}` });
  },
  page: async ({ page, context, browserName }, provide) => {
    // only Chromium asks for these
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    // the headers above would break the map's own requests, and no test needs the outside world
    await context.route((u) => u.hostname !== "localhost", (r) => r.abort());
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await provide(page);
    expect(errors, "errors on the page").toEqual([]);
  },
});
export { expect };

type AnyDraft = Record<string, unknown> & { id: string; publishedId?: string; card: { blocks: Record<string, unknown>[] }; guests?: { id: string; name: string }[] };
export const drafts = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("me:drafts") ?? "[]")) as Promise<AnyDraft[]>;

/** Where things are edited and sent: beside the invitation on a wide screen, from the bottom on a phone. */
export const panel = (page: Page) => page.locator("[data-panel]");
export const isWide = (page: Page) => page.viewportSize()!.width >= 1024;

export const noSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), "sideways scroll").toBeLessThanOrEqual(0);

const blocks = {
  heading: { id: "b-head", type: "heading", text: "¡Cumplo 6 años!", size: "xl", italic: false },
  text: { id: "b-text", type: "text", text: "Ven a celebrarlo.", align: "center", italic: false },
  date: { id: "b-date", type: "date", start: "2031-03-15T17:00", interactive: true },
  place: { id: "b-place", type: "place", name: "Chiquipark", address: "", interactive: true },
  rsvp: { id: "b-rsvp", type: "rsvp", collect: true, channel: "whatsapp", contacts: { whatsapp: "", sms: "", email: "" }, interactive: true },
  signature: { id: "b-sign", type: "signature", text: "Vera" },
};
export const party = (change: Partial<Record<keyof typeof blocks, object | null>> = {}) => ({
  v: 1, lang: "es", kind: "birthday", style: "confetti", seal: "icon:cake", sealShape: "scallop",
  blocks: Object.entries(blocks).flatMap(([k, b]) => { const c = change[k as keyof typeof blocks]; return c === null ? [] : [{ ...b, ...c }]; }),
});

/** A draft already on this device. */
export async function seed(page: Page, draft: object = {}) {
  const d = { id: "draft00001", updatedAt: Date.now(), card: party(), ...draft };
  await page.goto("/llms.txt"); // same origin, no app running
  await page.evaluate((x) => localStorage.setItem("me:drafts", JSON.stringify([x])), d);
  return d.id;
}

/** Turns the envelope over and opens it, like a guest. */
export async function openEnvelope(page: Page) {
  const envelope = page.getByRole("button", { name: /sobre/i }).first();
  await envelope.click();
  const open = page.getByRole("button", { name: /abrir/i }).first();
  await open.click();
  await expect(page.locator(".print-card")).toBeVisible();
  await expect(page.locator("main.reveal > [inert]")).toHaveCount(0);
}

export async function publish(page: Page, card: object, guests: object[] = []) {
  const r = await page.request.post("/api/publish", { data: { card, guests } });
  expect(r.ok()).toBe(true);
  return (await r.json()) as { id: string; key: string };
}
