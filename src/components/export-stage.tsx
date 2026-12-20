"use client";

import { getFontEmbedCSS, toSvg } from "html-to-image";
import JSZip from "jszip";
import { useEffect, useRef, useState } from "react";
import { closing } from "@/lib/closure/look";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import type { Card } from "@/lib/model";
import { exportMat, FONTS, handOf, type FontId } from "@/lib/styles";
import { CardView } from "./card/card-view";
import { Keepsake, keeps } from "./closure/keepsake";

/** JPG: light, for phones and chats (textured paper makes PNGs heavy). PNG: lossless, for print. */
export type ImageFormat = "jpeg" | "png";
export const EXT: Record<ImageFormat, string> = { jpeg: "jpg", png: "png" };

type Job = { card: Card; guestName?: string; shareUrl: string; format: ImageFormat; /** The closure's sticker, if the letter keeps it (components/closure/keepsake.tsx), and its drawn stamp. */ sticker: string | null; stamp: string | null; resolve: (b: Blob) => void; reject: (e: unknown) => void };

/** Drawn here, as in the editor: a draft has no picture on the server. Without it the letter still downloads. */
async function stickerOf(card: Card) {
  const c = closing(card, cardStyle(card));
  if (c.type !== "sticker" || !keeps(card)) return null;
  return (await import("@/lib/closure/raster.client")).drawn(c.look).catch(() => null);
}

/** The drawn or photo stamp, kept on the other corner. */
async function stampOf(card: Card) {
  const s = envelopeOf(card).slots["front-tr"];
  if (s?.kind !== "stamp" || !s.face || !s.postal) return null;
  return (await import("./extras/stamp")).stampPicture(s.face, s.postal).catch(() => null);
}

const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

/**
 * @font-face CSS for exactly the faces a letter uses. html-to-image can't see fonts set through CSS
 * variables, so we resolve the style's faces ourselves and let it embed those. Cached per font set.
 */
const fontCache = new Map<string, Promise<string>>();
const facesOf = (card: Card) => { const s = cardStyle(card); return [...new Set<FontId>([s.head, s.body, s.sign, ...(card.blocks.some((b) => b.type === "signature" && b.hand) ? [handOf(s.id)] : [])])].sort(); };
function fontsFor(card: Card) {
  const ids = facesOf(card);
  const key = ids.join(",");
  if (!fontCache.has(key)) {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;left:-9999px;top:0";
    for (const id of ids) {
      const span = document.createElement("span");
      span.style.fontFamily = root.getPropertyValue(FONTS[id].css.slice(4, -1)); // "var(--font-x)" → resolved family list
      span.textContent = "Aa";
      probe.append(span);
    }
    document.body.append(probe);
    fontCache.set(key, getFontEmbedCSS(probe).finally(() => probe.remove()));
  }
  return fontCache.get(key)!;
}

export const slug = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "letter";

/** Every style but corner-*: Safari would write those as a "corner" shorthand it can't read back, and round corners turn square. */
const styleProps = () => [...getComputedStyle(document.documentElement)].filter((p) => !p.startsWith("corner"));

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  await frame();
  return img;
};

const board = (width: number, height: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c.getContext("2d", { willReadFrequently: width < 600 })!;
};

/** The photos of a letter (not its emoji: SVG is always drawn in time): each one loaded from the SVG it was embedded in, and where it goes (in page pixels). */
async function photosOf(svg: string, el: HTMLElement) {
  const imgs = [...el.querySelectorAll("img")];
  if (!imgs.length) return [];
  const embedded = [...new DOMParser().parseFromString(decodeURIComponent(svg.slice(svg.indexOf(",") + 1)), "image/svg+xml").getElementsByTagName("img")];
  const box = el.getBoundingClientRect();
  const all = await Promise.all(imgs.map(async (i, n) => {
    const src = embedded[n]?.getAttribute("src");
    const r = i.getBoundingClientRect();
    const img = src?.startsWith("data:image/") && !src.startsWith("data:image/svg") && r.width && r.height ? await load(src).catch(() => null) : null;
    // a sticker lies at an angle: only its middle, upright enough to compare, is looked at
    const [w, h] = i.dataset.keepsake === undefined ? [r.width, r.height] : [i.offsetWidth, i.offsetHeight];
    return img && { img, x: r.left + (r.width - w) / 2 - box.left, y: r.top + (r.height - h) / 2 - box.top, w, h, cover: getComputedStyle(i).objectFit === "cover", loose: w !== r.width };
  }));
  return all.filter((p) => !!p);
}

/** Is this photo on the canvas? Compares its place with the photo itself. null: too see-through to tell. */
function shows(canvas: HTMLCanvasElement, scale: number, { img, x, y, w, h, cover, loose }: Awaited<ReturnType<typeof photosOf>>[number]) {
  const before = board(w * scale, h * scale);
  const { width: W, height: H } = before.canvas;
  before.drawImage(canvas, x * scale, y * scale, w * scale, h * scale, 0, 0, W, H);
  const photo = board(W, H);
  const { naturalWidth: nw, naturalHeight: nh } = img;
  const k = cover ? Math.max(w / nw, h / nh) : 0;
  const [sw, sh] = cover ? [w / k, h / k] : [nw, nh];
  photo.drawImage(img, (nw - sw) / 2, (nh - sh) / 2, sw, sh, 0, 0, W, H);
  // Averages over a grid, so sharpness doesn't matter; only the middle, so round corners don't either.
  const N = 6;
  let seen = false;
  const [cw, ch] = [Math.max(1, Math.floor((W * 0.7) / N)), Math.max(1, Math.floor((H * 0.7) / N))];
  for (let n = 0; n < N * N; n++) {
    const at = [W * 0.15 + (n % N) * cw, H * 0.15 + Math.floor(n / N) * ch, cw, ch].map(Math.round) as [number, number, number, number];
    const now = before.getImageData(...at).data, want = photo.getImageData(...at).data;
    const off = [0, 0, 0];
    let solid = 0;
    for (let i = 0; i < want.length; i += 4) {
      if (want[i + 3] < 250) continue; // see-through: the paper shows here, with or without the photo
      solid++;
      for (let j = 0; j < 3; j++) off[j] += want[i + j] - now[i + j];
    }
    if (solid <= want.length / 40) continue;
    seen = true;
    if (off.some((v) => Math.abs(v / solid) > (loose ? 45 : 12))) return false;
  }
  return seen || null;
}

/* A strip under the letter, cut off before saving: one word in each of its faces, to tell whether they have arrived. */
const STRIP = { height: 44, word: "Rag8&mW", size: 28, step: 190 };

/** Is this word in its own face? Its ink, column by column, is closer to the page's own drawing of it than to the stand-in's. */
function inFace(canvas: HTMLCanvasElement, scale: number, top: number, word: HTMLElement) {
  const [W, H, BIN] = [Math.floor(STRIP.step * scale), Math.floor(STRIP.height * scale), Math.round(3 * scale)];
  const ink = (paint: (c: CanvasRenderingContext2D) => void) => {
    const c = board(W, H);
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = "#000";
    paint(c);
    const { data } = c.getImageData(0, 0, W, H);
    const bins = new Array<number>(Math.ceil(W / BIN)).fill(0);
    for (let i = 0; i < data.length; i += 4) bins[Math.floor(((i / 4) % W) / BIN)] += 255 - data[i];
    return bins;
  };
  const write = (family: string) => ink((c) => { c.font = `${STRIP.size * scale}px ${family}`; c.fillText(STRIP.word, 0, H * 0.7); });
  const now = ink((c) => c.drawImage(canvas, word.offsetLeft * scale, top * scale, W, H, 0, 0, W, H));
  const off = (family: string) => write(family).reduce((sum, v, i) => sum + Math.abs(v - now[i]), 0);
  const [own, ...rest] = getComputedStyle(word).fontFamily.split(",");
  return off(own) <= off(rest.join(",") || "serif");
}

/**
 * The letter's SVG on a canvas at 2×, photos and fonts included. Safari says the SVG is ready before the photos and
 * the fonts in it are, and only gets a photo ready, for that size, once it draws: the first drawing has holes, or a
 * stand-in face. So it is drawn again until everything shows. Other browsers get it right the first time.
 */
async function draw(svg: string, el: HTMLElement) {
  const { offsetWidth: w, offsetHeight } = el;
  const h = offsetHeight - STRIP.height;
  const words = [...el.querySelectorAll<HTMLElement>("[data-strip] span")];
  const scale = Math.min(2, 16384 / Math.max(w, offsetHeight));
  const ctx = board(w * scale, offsetHeight * scale);
  const [img, photos] = await Promise.all([load(svg), photosOf(svg, el)]);
  const start = performance.now();
  for (; ; await new Promise((r) => setTimeout(r, 50))) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(img, 0, 0, w * scale, offsetHeight * scale);
    const time = performance.now() - start;
    const there = photos.map((p) => shows(ctx.canvas, scale, p));
    const faces = words.every((word) => inFace(ctx.canvas, scale, h, word));
    if (time > 5000 || (faces && !there.includes(false) && (time > 400 || !there.includes(null)))) break;
  }
  const out = board(w * scale, h * scale);
  out.drawImage(ctx.canvas, 0, 0);
  return out.canvas;
}

/**
 * Renders letters to JPG or PNG. A hidden stage mounts the letter in its *flat* variant (no buttons, maps or
 * live counters), waits for fonts/images, and rasterizes it at 2×. Fonts are embedded once per session.
 */
export function useLetterImages() {
  const [job, setJob] = useState<Job | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!job) return;
    let alive = true;
    (async () => {
      try {
        // asked for by name: "ready" can come before a face this letter has only just asked for
        const root = getComputedStyle(document.documentElement);
        await Promise.all(facesOf(job.card).flatMap((f) => [400, 700].map((w) => document.fonts.load(`${w} 28px ${root.getPropertyValue(FONTS[f].css.slice(4, -1))}`, STRIP.word).catch(() => {}))));
        await document.fonts.ready;
        await frame(); await frame();
        const el = stage.current!.querySelector("[data-export]")! as HTMLElement;
        await Promise.all([...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
        await new Promise((r) => setTimeout(r, 120)); // QR codes render asynchronously
        const fontEmbedCSS = await fontsFor(job.card);
        // Capture the mat, not the article: backgroundColor on the article would replace its own paper.
        // The mat is the page colour showing through the letter's radius.
        const svg = await toSvg(el, { fontEmbedCSS, cacheBust: true, style: { margin: "0" }, includeStyleProperties: styleProps() });
        const canvas = await draw(svg, el);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, `image/${job.format}`, 0.9));
        if (!blob) throw new Error("render");
        job.resolve(blob);
      } catch (e) {
        job.reject(e);
      } finally {
        if (alive) setJob(null);
      }
    })();
    return () => { alive = false; };
  }, [job]);

  /** One image. Calls are serialized by awaiting them. */
  const render = (card: Card, shareUrl: string, guestName: string | undefined, format: ImageFormat) =>
    Promise.all([stickerOf(card), stampOf(card)]).then(([sticker, stamp]) => new Promise<Blob>((resolve, reject) => setJob({ card, guestName, shareUrl, format, sticker, stamp, resolve, reject })));

  /** Many images (one per guest) in a ZIP. */
  const renderZip = async (card: Card, items: { name?: string; shareUrl: string }[], format: ImageFormat, onProgress?: (done: number) => void) => {
    const zip = new JSZip();
    const used = new Set<string>();
    for (const [i, it] of items.entries()) {
      let file = slug(it.name ?? "letter");
      while (used.has(file)) file += "-2";
      used.add(file);
      zip.file(`${file}.${EXT[format]}`, await render(card, it.shareUrl, it.name, format));
      onProgress?.(i + 1);
    }
    return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  };

  const stageEl = job && (
    <div aria-hidden className="pointer-events-none fixed left-[-12000px] top-0 w-[600px]" ref={stage}>
      <div data-export className="relative w-[36rem]" style={{ background: exportMat(cardStyle(job.card)) }}>
        <CardView card={job.card} shareUrl={job.shareUrl} guestName={job.guestName} flat className="!shadow-none" />
        <Keepsake card={job.card} src={job.sticker} stamp={job.stamp} inside />
        <div data-strip className="relative overflow-hidden" style={{ height: STRIP.height, background: "#fff", color: "#000" }}>
          {facesOf(job.card).map((f, i) => (
            <span key={f} className="absolute top-0 whitespace-nowrap" style={{ left: i * STRIP.step, fontFamily: FONTS[f].css, fontSize: STRIP.size, lineHeight: `${STRIP.height}px` }}>{STRIP.word}</span>
          ))}
        </div>
      </div>
    </div>
  );

  return { stage: stageEl, render, renderZip, busy: !!job };
}
