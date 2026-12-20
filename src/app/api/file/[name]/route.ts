import { SHORT } from "@/lib/cache";
import { readImage, readImagePart } from "@/lib/store.server";

const TYPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

/**
 * Serves uploaded and generated images and videos (private Blob store, or .data/img in local dev). Videos answer byte
 * ranges: Safari plays nothing that doesn't, and a player seeks with them.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/file/[name]">) {
  const { name } = await ctx.params;
  const ext = name.split(".").pop() ?? "";
  const type = TYPE[ext] ?? `image/${ext}`;
  // a name never changes what it shows, so whoever saw it can keep it a day; the network, ten minutes
  const headers = { "content-type": type, ...SHORT, "cache-control": "public, max-age=86400, immutable", "accept-ranges": "bytes" };
  const range = type.startsWith("video/") && /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range) {
    // only the bytes asked for are read: a player asks for a video in many pieces
    const part = await readImagePart(name, (size) => {
      let start = range[1] ? Number(range[1]) : size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : size - 1;
      start = Math.max(0, start);
      end = Math.min(end, size - 1);
      return !(start <= end) || start >= size ? null : [start, end];
    });
    if (!part) return new Response("Not found", { status: 404 });
    const { size, bytes } = part;
    if (!bytes) return new Response(null, { status: 416, headers: { ...headers, "content-range": `bytes */${size}` } });
    const start = range[1] ? Math.max(0, Number(range[1])) : Math.max(0, size - Number(range[2])), end = start + bytes.byteLength - 1;
    return new Response(new Uint8Array(bytes), { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(bytes.byteLength) } });
  }
  const data = await readImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers });
}
