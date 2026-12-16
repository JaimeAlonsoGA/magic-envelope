import { closing, lookKey } from "@/lib/closure/look";
import { draw } from "@/lib/closure/picture.server";
import { cardStyle } from "@/lib/envelope";
import { loadCard } from "@/lib/store.server";

/**
 * The sticker or the wax on a letter's envelope, as the small picture a guest downloads (4 to 26 kB). Drawn when it
 * is first asked for; `v` names the drawing (lib/closure/look.ts), so it is then kept until the closure changes.
 */
export async function GET(req: Request, ctx: RouteContext<"/c/[id]/closure.webp">) {
  const card = await loadCard((await ctx.params).id);
  const shut = card && closing(card, cardStyle(card));
  if (shut?.type !== "sticker") return new Response("Not found", { status: 404 });
  try {
    const picture = await (await draw(shut.look)).webp({ quality: 86, alphaQuality: 90 }).toBuffer();
    const fresh = new URL(req.url).searchParams.get("v") === lookKey(shut.look);
    return new Response(new Uint8Array(picture), {
      headers: { "content-type": "image/webp", "cache-control": fresh ? "public, max-age=31536000, immutable" : "public, max-age=300", "x-content-type-options": "nosniff" },
    });
  } catch (e) {
    // its photo is gone, or its letters' font didn't arrive: the envelope opens without it, and the next one tries again
    console.error("closure not drawn", e);
    return new Response("Not available", { status: 503, headers: { "cache-control": "no-store" } });
  }
}
