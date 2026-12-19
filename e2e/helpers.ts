import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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
    // WebKit never lets a script read the clipboard: keep what the app wrote, once the browser has accepted it
    else await context.addInitScript(() => {
      const c = navigator.clipboard, w = window as unknown as { copied?: string };
      if (!c) return;
      const write = c.write.bind(c), writeText = c.writeText.bind(c);
      c.writeText = async (t) => { await writeText(t); w.copied = t; };
      c.write = async (items) => { await write(items); w.copied = await (await items[0].getType("text/plain")).text(); };
    });
    // the headers above would break the map's own requests, and no test needs the outside world
    await context.route((u) => !["localhost", "127.0.0.1"].includes(u.hostname), (r) => r.abort());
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

/** What the last copy left on the clipboard. */
export const clipboard = (page: Page) => page.evaluate(() => (window as unknown as { copied?: string }).copied ?? navigator.clipboard.readText());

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
  expect(r.ok(), `${r.status()} ${r.ok() ? "" : await r.text()}`).toBe(true);
  return (await r.json()) as { id: string; key: string };
}

/** No accessibility problems that a scan can find, on what's on screen now. */
export async function axe(page: Page) {
  await page.evaluate(() => scrollTo(0, 0)); // or the top bar covers whatever happens to be under it
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
  if (!(await page.evaluate(() => "axe" in window))) await page.evaluate(readFileSync(createRequire(__filename).resolve("axe-core/axe.min.js"), "utf8"));
  const found = await page.evaluate(async () => {
    const r = await (window as unknown as { axe: { run: (on: Document, o: object) => Promise<{ violations: { id: string; nodes: { html: string; failureSummary?: string }[] }[] }> } }).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.html.slice(0, 160)} ${n.failureSummary ?? ""}`).join(" / ")}`);
  });
  expect(found, "accessibility").toEqual([]);
}
