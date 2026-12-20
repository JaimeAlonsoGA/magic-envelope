import { SHORT } from "@/lib/cache";
import { readImage } from "@/lib/store.server";

const TYPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

/**
 * Serves uploaded and generated images and videos (private Blob store, or .data/img in local dev). Videos answer byte
 * ranges: Safari plays nothing that doesn't, and a player seeks with them.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/file/[name]">) {
  const { name } = await ctx.params;
  const data = await readImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  const ext = name.split(".").pop() ?? "";
  const type = TYPE[ext] ?? `image/${ext}`;
  // a name never changes what it shows, so whoever saw it can keep it a day; the network, ten minutes
  const headers = { "content-type": type, ...SHORT, "cache-control": "public, max-age=86400, immutable", "accept-ranges": "bytes" };
  const range = type.startsWith("video/") && /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range) {
    const size = data.byteLength;
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (!(start <= end) || start >= size) return new Response(null, { status: 416, headers: { ...headers, "content-range": `bytes */${size}` } });
    return new Response(data.slice(start, end + 1), { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
  }
  return new Response(new Uint8Array(data), { headers });
}
