/**
 * A closure drawn in the browser, for the one who is making it: the same plan and the same engine as the server
 * (picture.server.ts), with a canvas to place the artwork. Guests never load this: they get a small picture.
 */
import { displayImageSrc } from "../media";
import { lookKey, type Look } from "./look";
import { FACES, light, plan, surface, type Item } from "./relief";

const board = (w: number, h = w) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c.getContext("2d", { willReadFrequently: true })!;
};

const images = new Map<string, Promise<HTMLImageElement>>();
function image(src: string) {
  let p = images.get(src);
  if (!p) {
    p = (async () => { const i = new Image(); i.src = src; await i.decode(); return i; })();
    p.catch(() => images.delete(src)); // a bad connection must not be remembered
    if (images.size > 80) images.clear();
    images.set(src, p);
  }
  return p;
}
const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
/** Safari draws an SVG at its natural size first, so it is given a large one. */
const die = async (file: string) => svgUrl((await (await fetch(file, { cache: "force-cache" })).text()).replace(/width="\d+" height="\d+"/, 'width="512" height="512"'));
const dies = new Map<string, Promise<string>>();

async function place(x: CanvasRenderingContext2D, i: Item, n: number) {
  const fit = (img: HTMLImageElement, cx: number, cy: number, size: number) => {
    const w = img.naturalWidth || 1, h = img.naturalHeight || 1, k = size / Math.max(w, h);
    x.drawImage(img, cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k);
  };
  switch (i.what) {
    case "emoji": {
      const file = `/closure/${i.file}`;
      if (i.file.endsWith(".webp")) return fit(await image(file), n / 2, n / 2, i.size);
      if (!dies.has(file)) { const d = die(file); d.catch(() => dies.delete(file)); dies.set(file, d); }
      return fit(await image(await dies.get(file)!), n / 2, n / 2, i.size);
    }
    case "svg": return fit(await image(svgUrl(i.svg)), i.x, i.y, i.size);
    case "text": {
      const { weight } = FACES[i.font], family = getComputedStyle(document.documentElement).getPropertyValue(`--font-${i.font}`) || "serif";
      await document.fonts.load(`${weight} 40px ${family}`, i.text).catch(() => {});
      x.save();
      x.font = `${weight} 100px ${family}`;
      x.fillStyle = i.color;
      const m = x.measureText(i.text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const k = Math.min(i.w / Math.max(1, w), i.h / Math.max(1, h));
      x.translate(i.x, i.y); x.scale(k, k);
      x.fillText(i.text, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      x.restore();
      return;
    }
    case "photo": {
      const img = await image(displayImageSrc(i.src)), w = img.naturalWidth, h = img.naturalHeight;
      const small = board(24);
      small.drawImage(img, 0, 0, 24, 24);
      const d = small.getImageData(0, 0, 24, 24).data;
      let gone = 0;
      for (let p = 3; p < d.length; p += 4) if (d[p] < 128) gone++;
      if (gone > 40) return fit(img, n / 2, n / 2, i.size); // it comes cut out: its silhouette is the sticker
      const k = Math.min(w, h);
      x.save();
      x.beginPath(); x.arc(n / 2, n / 2, i.r, 0, 7); x.clip();
      x.imageSmoothingQuality = "high";
      x.drawImage(img, (w - k) / 2, (h - k) * 0.22, k, k, n / 2 - i.r, n / 2 - i.r, i.r * 2, i.r * 2);
      x.restore();
    }
  }
}

const made = new Map<string, Promise<string>>();

/** The closure as a picture's address (a data URL, so it also goes into downloads). The same one for the same look. */
export function drawn(look: Look, n = 360): Promise<string> {
  const key = `${lookKey(look)}:${n}`;
  let p = made.get(key);
  if (!p) {
    p = (async () => {
      const x = board(n);
      for (const i of plan(look, n)) await place(x, i, n);
      const out = light(surface(look, x.getImageData(0, 0, n, n).data, n));
      x.putImageData(new ImageData(out as Uint8ClampedArray<ArrayBuffer>, n, n), 0, 0);
      return x.canvas.toDataURL();
    })();
    p.catch(() => made.delete(key));
    if (made.size > 60) made.delete(made.keys().next().value!);
    made.set(key, p);
  }
  return p;
}
