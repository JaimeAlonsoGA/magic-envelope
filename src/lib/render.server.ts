import "server-only";
import type { Browser } from "puppeteer-core";
import type { Card } from "./model";
import { SITE_URL } from "./site";

/**
 * Letters as images on the server, drawn by a real browser from the same page the app shows, so an
 * agent's PNG/JPEG matches the editor's export exactly. Vercel uses the packaged Chromium; local
 * development uses the installed Chrome (CHROME_PATH to override).
 */
export type ImageFormat = "png" | "jpeg";

const LOCAL_CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function launch(): Promise<Browser> {
  const puppeteer = (await import("puppeteer-core")).default;
  if (!process.env.VERCEL) return puppeteer.launch({ executablePath: LOCAL_CHROME, headless: true });
  const chromium = (await import("@sparticuz/chromium")).default;
  return puppeteer.launch({
    args: await puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

/** The renderer reads the published letter from this deployment's own public site. */
const origin = () => (process.env.VERCEL && process.env.VERCEL_ENV !== "production" && process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : SITE_URL);

/** Why there is no image. long: see `tooLongToDraw`. slow: it took more than DRAW_MS. gone: nobody is waiting for it any more. */
export class NotDrawn extends Error {
  constructor(readonly why: "long" | "slow" | "gone", readonly done: number) { super(why); }
}
/**
 * The most that is drawn as an image. What it takes grows with the length: 20,000 characters, about 3,500 words, are
 * 5 seconds and a PNG of 36 MB; three times that, 26 seconds and 108 MB (measured on a Mac, slower on a server). A
 * short letter can be tall too (many pictures, empty lines), so the page is measured before drawing it.
 */
export const MAX_DRAWN = 20_000;
const MAX_TALL = 15_000, DRAW_MS = 30_000;
const NAMES = /^(?:id|type|kind|align|size|shape|channel)$/;
/** Its words, without the addresses of pictures and links or the names of things. */
export function drawnLength(of: unknown): number {
  if (typeof of === "string") return /^(?:https?:|data:|\/api\/)/i.test(of) ? 0 : of.length;
  return of && typeof of === "object" ? Object.entries(of).reduce((n, [k, v]) => n + (NAMES.test(k) ? 0 : drawnLength(v)), 0) : 0;
}
export const tooLongToDraw = (card: Card) => drawnLength(card.blocks) > MAX_DRAWN;

/** Render one image per guest (null = the letter without a name), in one browser session. Stops when `signal` says nobody waits for them. */
export async function renderLetters(id: string, guests: (string | null)[], format: ImageFormat, signal?: AbortSignal) {
  const out: Uint8Array[] = [];
  const fail = (why: NotDrawn["why"]) => new NotDrawn(why, out.length);
  /** One step, with its time. What is left running ends with the browser. */
  const within = async <T,>(work: Promise<T>, ms: number): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined, leave = () => {};
    work.catch(() => {});
    try {
      return await Promise.race([work, new Promise<never>((_, no) => {
        timer = setTimeout(() => no(fail("slow")), ms);
        leave = () => no(fail("gone"));
        if (signal?.aborted) leave(); else signal?.addEventListener("abort", leave);
      })]);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", leave);
    }
  };
  if (signal?.aborted) throw fail("gone");
  const starting = launch();
  try {
    const browser = await within(starting, DRAW_MS);
    const page = await within(browser.newPage(), DRAW_MS);
    await page.setViewport({ width: 640, height: 900, deviceScaleFactor: 2 });
    const draw = async (g: string | null) => {
      await page.goto(`${origin()}/render/${id}${g ? `?g=${encodeURIComponent(g)}` : ""}`, { waitUntil: "networkidle0", timeout: 0 }); // `within` says when it is enough
      await page.evaluate(() => document.fonts.ready);
      const el = await page.$("#letter");
      if (!el) throw new Error("letter not found");
      if (await el.evaluate((e) => e.getBoundingClientRect().height) > MAX_TALL) throw fail("long");
      // #letter paints the style's page colour into the rounded corners, so PNG and JPEG are both a finished rectangle.
      return el.screenshot(format === "jpeg" ? { type: "jpeg", quality: 88 } : { type: "png" });
    };
    for (const g of guests) out.push(await within(draw(g), DRAW_MS));
    return out;
  } finally {
    // in the middle of a long drawing it doesn't answer, so it isn't asked twice
    const closed = starting.then(async (b) => {
      const timer = setTimeout(() => b.process()?.kill("SIGKILL"), 2000);
      await b.close().catch(() => {});
      clearTimeout(timer);
    }, () => {});
    await Promise.race([closed, new Promise((ok) => setTimeout(ok, 2500))]);
  }
}
