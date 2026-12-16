import { z } from "zod";
import { copyCardImages } from "@/lib/media.server";
import { Card, PublicGuest } from "@/lib/model";
import { tooManyPictures } from "@/lib/pictures";
import { limited } from "@/lib/ratelimit.server";
import { createCard, loadCardForEdit, saveCard } from "@/lib/store.server";

const Body = z.object({
  card: Card,
  id: z.string().regex(/^[\w-]{6,32}$/).optional(), // present when re-publishing
  key: z.string().min(16).max(64).optional(),
  guests: z.array(PublicGuest).max(1000).default([]), // names only: contacts never leave the device
});

export async function POST(req: Request) {
  if (limited(req, "publish", 60, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad" }, { status: 400 });

  const { id, key, guests } = parsed.data;
  const many = tooManyPictures(parsed.data.card);
  // before anything is copied or written
  if (many && !(id && key && !tooManyPictures(parsed.data.card, await loadCardForEdit(id, key)))) return Response.json({ error: "pictures" }, { status: 400 });
  const { card } = await copyCardImages(parsed.data.card);
  if (id && key && (await saveCard(id, card, key, guests))) return Response.json({ id, key, card });
  if (many) return Response.json({ error: "pictures" }, { status: 400 }); // deleted meanwhile
  // New, or the letter is gone, or the key isn't its own: a brand-new letter, with a new link.
  const made = await createCard(card, guests, "app");
  return Response.json({ id: made.id, key: made.key, card });
}
