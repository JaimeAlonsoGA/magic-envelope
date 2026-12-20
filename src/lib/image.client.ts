import { browserHeader, uploaded } from "./browser-id";
import { CENTRE, focusOf, type Focus } from "./framing";
import { VIDEO_MAX_BYTES, VIDEO_TYPES } from "./video";

/** Downscale a picked photo to ≤1600px JPEG before upload. `clear`: a picture that may be cut out keeps its see-through parts. */
export async function shrink(file: File, max = 1600, clear = false): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), clear && /png|webp/.test(file.type) ? "image/png" : "image/jpeg", 0.85));
}

export async function uploadImage(file: File, max?: number, clear?: boolean): Promise<string> {
  const fd = new FormData();
  // Some formats (e.g. HEIC on Chrome) can't be decoded in-browser: send the original if it's small enough.
  fd.append("file", await shrink(file, max, clear).catch(() => file));
  const r = await fetch("/api/upload", { method: "POST", headers: browserHeader(), body: fd });
  if (!r.ok) throw new Error(String(r.status));
  return uploaded((await r.json()).src);
}

/** Where the eye goes in a picture (lib/framing.ts), read from a copy 64 pixels across. */
export function focusIn(img: CanvasImageSource, w: number, h: number): Focus {
  try {
    const k = 64 / Math.max(w, h), cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const g = canvas.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(img, 0, 0, cw, ch);
    return focusOf(g.getImageData(0, 0, cw, ch).data, cw, ch);
  } catch {
    return CENTRE; // a picture from another site can't be read here
  }
}

/** A photo for a letter: uploaded as uploadImage does, with its proportions and where it is best held. */
export async function uploadPhoto(file: File): Promise<{ src: string; w?: number; h?: number; focus?: Focus }> {
  const seen = await createImageBitmap(file).then((bmp) => {
    const out = { w: bmp.width, h: bmp.height, focus: focusIn(bmp, bmp.width, bmp.height) };
    bmp.close();
    return out;
  }, () => null);
  return { src: await uploadImage(file), ...seen };
}

export async function imagine(prompt: string, style: string, shape: string): Promise<string> {
  const r = await fetch("/api/imagine", {
    method: "POST",
    headers: { "content-type": "application/json", ...browserHeader() },
    body: JSON.stringify({ prompt, style, shape }),
  });
  // "today": the day's total for everyone, or this connection's part of it, is used up
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error === "today" ? "today" : String(r.status));
  return uploaded((await r.json()).src);
}

/** A still of a video, from a little way in (the first frame is often black). Null when the browser can't read it. */
export function videoStill(file: Blob, max = 1280): Promise<Blob | null> {
  return new Promise((done) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    const end = (b: Blob | null) => { URL.revokeObjectURL(url); done(b); };
    const timer = setTimeout(() => end(null), 15_000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onerror = () => { clearTimeout(timer); end(null); };
    v.onloadedmetadata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 3); };
    v.onseeked = () => {
      clearTimeout(timer);
      const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(v.videoWidth * k);
      canvas.height = Math.round(v.videoHeight * k);
      if (!canvas.width || !canvas.height) return end(null);
      canvas.getContext("2d")!.drawImage(v, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => end(b), "image/jpeg", 0.85);
    };
    v.src = url;
  });
}

/** A video as it is, and a still of it to show before it plays. "too_big" and "bad" are what the person is told. */
export async function uploadVideo(file: File): Promise<{ src: string; poster?: string }> {
  if (file.size > VIDEO_MAX_BYTES) throw new Error("too_big");
  if (!VIDEO_TYPES[file.type]) throw new Error("bad");
  const still = await videoStill(file);
  const fd = new FormData();
  fd.append("file", file);
  const [r, poster] = await Promise.all([
    fetch("/api/upload", { method: "POST", headers: browserHeader(), body: fd }),
    still ? uploadImage(new File([still], "still.jpg", { type: "image/jpeg" })).catch(() => undefined) : undefined,
  ]);
  if (r.status === 413) throw new Error("too_big");
  if (!r.ok) throw new Error(r.status === 400 ? "bad" : String(r.status));
  return { src: uploaded((await r.json()).src), ...(poster ? { poster } : {}) };
}
