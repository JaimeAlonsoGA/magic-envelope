import { SHORT } from "@/lib/cache";
import { fileSlug, listTitle } from "@/lib/blocks";
import { spend } from "@/lib/budget.server";
import { noMoreImages, notDrawn, tooLong } from "@/lib/render-limit.server";
import { connectionOf, limited } from "@/lib/ratelimit.server";
import { renderLetters, tooLongToDraw, type ImageFormat } from "@/lib/render.server";
import { loadPublished } from "@/lib/store.server";

// Not 60: the assistant uses 60, and Vercel packs routes that share a timeout into one function.
export const maxDuration = 90;

/**
 * One letter as an image: GET /api/v1/letters/:id/image?g=<guestId>&format=png|jpeg
 * The same capability as the guest's link (whoever has the link can see the letter). Copies are
 * kept for ten minutes; ?v= (as returned by the API) changes with the letter, so a change is seen at once.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/v1/letters/[id]/image">) {
  if (limited(req, "api-image", 120, 60 * 60 * 1000)) return Response.json({ error: { code: "rate_limited" } }, { status: 429 });
  const { id } = await ctx.params;
  const q = new URL(req.url).searchParams;
  const g = q.get("g") ?? undefined;
  const format: ImageFormat = q.get("format") === "jpeg" ? "jpeg" : "png";
  const data = await loadPublished(id, g);
  if (!data || (g && !data.guestId)) return Response.json({ error: { code: "not_found", message: "Unknown letter or guest." } }, { status: 404 });
  if (tooLongToDraw(data.card)) return tooLong(req, data.card.lang);
  const spent = await spend("render", connectionOf(req));
  if (!spent) return noMoreImages(req, data.card.lang);
  let img: Uint8Array;
  try { [img] = await renderLetters(id, [g ?? null], format, req.signal); } catch (e) { return notDrawn(req, data.card.lang, e, spent, 1); }
  const ext = format === "jpeg" ? "jpg" : "png";
  const filename = fileSlug(data.guestName ? `${listTitle(data.card)}-${data.guestName}` : listTitle(data.card));
  return new Response(new Uint8Array(img), {
    headers: {
      "content-type": `image/${format}`,
      "access-control-allow-origin": "*",
      ...SHORT,
      ...(q.get("download") ? { "content-disposition": `attachment; filename="${filename}.${ext}"` } : {}),
    },
  });
}
