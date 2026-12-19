import { SHORT } from "@/lib/cache";
import { readImage } from "@/lib/store.server";

/** Serves uploaded and generated images (private Blob store, or .data/img in local dev). */
export async function GET(_req: Request, ctx: RouteContext<"/api/file/[name]">) {
  const { name } = await ctx.params;
  const data = await readImage(name);
  if (!data) return new Response("Not found", { status: 404 });
  const ext = name.split(".").pop();
  const type = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  return new Response(new Uint8Array(data), { headers: { "content-type": type, // a name never changes what it shows, so whoever saw it can keep it a day; the network, ten minutes
    ...SHORT, "cache-control": "public, max-age=86400, immutable" } });
}
