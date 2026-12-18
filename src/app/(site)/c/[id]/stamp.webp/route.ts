import sharp from "sharp";
import { envelopeOf } from "@/lib/envelope";
import { drawStamp } from "@/lib/extras/stamp.server";
import { loadCard } from "@/lib/store.server";

/**
 * A letter's drawn or photo stamp alone, for the corner of the letter as the server draws it to a picture
 * (render/[id]). Kept for a day: the postmark of a letter without a date says the day it is looked at.
 */
export async function GET(_req: Request, ctx: RouteContext<"/c/[id]/stamp.webp">) {
  const card = await loadCard((await ctx.params).id);
  const slot = card && envelopeOf(card).slots["front-tr"];
  if (slot?.kind !== "stamp" || !slot.face || !slot.postal) return new Response("Not found", { status: 404 });
  try {
    const picture = await sharp(await drawStamp(slot.face, slot.postal)).webp({ quality: 88, alphaQuality: 90 }).toBuffer();
    return new Response(new Uint8Array(picture), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
  } catch (e) {
    console.error("stamp not drawn", e);
    return new Response("Not available", { status: 503, headers: { "cache-control": "no-store" } });
  }
}
