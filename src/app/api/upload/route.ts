import { nanoid } from "nanoid";
import { limited } from "@/lib/ratelimit.server";
import { browserOf, saveImage } from "@/lib/store.server";
import { VIDEO_MAX_BYTES, VIDEO_TYPES } from "@/lib/video";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Images are resized client-side (≤1600px), so they stay well under the 4.5 MB body limit. Videos aren't: a short clip
 * as it comes, up to VIDEO_MAX_BYTES, and a link for anything longer. The content has to be what its type says.
 */
export async function POST(req: Request) {
  if (limited(req, "upload", 40, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof Blob)) return Response.json({ error: "bad" }, { status: 400 });
  const video = VIDEO_TYPES[file.type];
  if (video) {
    if (file.size > VIDEO_MAX_BYTES) return Response.json({ error: "too_big", max: VIDEO_MAX_BYTES }, { status: 413 });
    if (!isVideo(new Uint8Array(await file.slice(0, 16).arrayBuffer()), video)) return Response.json({ error: "bad" }, { status: 400 });
    const src = await saveImage(`${nanoid(12)}.${video}`, file, file.type, { by: browserOf(req) });
    return Response.json({ src });
  }
  if (!TYPES[file.type] || file.size > 4 * 1024 * 1024) return Response.json({ error: "bad" }, { status: 400 });
  const src = await saveImage(`${nanoid(12)}.${TYPES[file.type]}`, file, file.type, { by: browserOf(req) });
  return Response.json({ src });
}

/** MP4 and QuickTime start with a box whose type is "ftyp" (or an older one); WebM with the EBML mark. */
function isVideo(head: Uint8Array, ext: string) {
  if (ext === "webm") return head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  const box = String.fromCharCode(...head.slice(4, 8));
  return ["ftyp", "moov", "mdat", "free", "wide", "skip"].includes(box);
}
