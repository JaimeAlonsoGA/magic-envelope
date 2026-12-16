import "server-only";
import { readFile } from "fs/promises";
import { ImageResponse } from "next/og";
import path from "path";
import sharp from "sharp";
import { createElement } from "react";
import { isOwnImage } from "../media";
import { ogFont } from "../og-fonts.server";
import { readImage } from "../store.server";
import type { Look } from "./look";
import { FACES, light, plan, surface, type Item } from "./relief";

/**
 * A closure drawn on the server, with no browser: sharp places the flat artwork (it ships with Next, for its own
 * images) and the engine lights it. Letters made by agents get the same picture as those made in the editor.
 */
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
type Layer = { input: Buffer; left: number; top: number };
/** Bad or huge files: the largest photo a phone takes, and no more. */
const PHOTO = { limitInputPixels: 60_000_000, failOn: "error", autoOrient: true } as const;

/** A picture inside w×h, centred on (x, y). */
async function fit(input: Buffer, x: number, y: number, w: number, h = w): Promise<Layer> {
  const { data, info } = await sharp(input).resize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { fit: "inside" }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  return { input: data, left: Math.round(x - info.width / 2), top: Math.round(y - info.height / 2) };
}

async function layer(i: Item, n: number): Promise<Layer> {
  switch (i.what) {
    case "emoji": {
      const file = await readFile(path.join(process.cwd(), "public", "closure", i.file));
      return fit(i.file.endsWith(".svg") ? await sharp(file, { density: 72 * 12 }).png().toBuffer() : file, n / 2, n / 2, i.size);
    }
    case "svg": return fit(Buffer.from(i.svg), i.x, i.y, i.size);
    case "text": {
      const font = await ogFont(i.font, i.text, FACES[i.font].weight);
      if (!font) throw new Error(`font ${i.font}`);
      const size = 200, width = Math.round(size * 1.3 * ([...i.text].length + 1));
      const drawn = new ImageResponse(createElement("div", { style: { display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", color: i.color, fontSize: size, fontFamily: font.name, whiteSpace: "pre" } }, i.text), { width, height: size * 2, fonts: [font], emoji: "twemoji" });
      return fit(await sharp(Buffer.from(await drawn.arrayBuffer())).trim({ background: CLEAR, threshold: 1 }).png().toBuffer(), i.x, i.y, i.w, i.h);
    }
    case "photo": {
      const name = isOwnImage(i.src) ? new URL(i.src, "http://x").pathname.slice("/api/file/".length) : null;
      const file = name && await readImage(name);
      if (!file) throw new Error("photo not here");
      const photo = sharp(file, PHOTO);
      // does it come already cut out? then its own silhouette is the sticker
      const small = await photo.clone().ensureAlpha().resize(24, 24, { fit: "fill" }).raw().toBuffer();
      let gone = 0;
      for (let p = 3; p < small.length; p += 4) if (small[p] < 128) gone++;
      if (gone > 40) return fit(await photo.resize(n, n, { fit: "inside" }).png().toBuffer(), n / 2, n / 2, i.size);
      const d = Math.round(i.r * 2), { autoOrient: m } = await photo.metadata(), k = Math.min(m.width, m.height);
      const input = await photo.extract({ left: Math.round((m.width - k) / 2), top: Math.round((m.height - k) * 0.22), width: k, height: k }).resize(d, d)
        .composite([{ input: Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}"/></svg>`), blend: "dest-in" }]).png().toBuffer();
      return { input, left: Math.round((n - d) / 2), top: Math.round((n - d) / 2) };
    }
  }
}

/** RGBA pixels of a closure, n×n. Throws when its photo or its font can't be had. */
export async function draw(look: Look, n = 360) {
  const layers = await Promise.all(plan(look, n).map((i) => layer(i, n)));
  const flat = await sharp({ create: { width: n, height: n, channels: 4, background: CLEAR } }).composite(layers).raw().toBuffer();
  return sharp(light(surface(look, new Uint8ClampedArray(flat), n)), { raw: { width: n, height: n, channels: 4 } });
}
