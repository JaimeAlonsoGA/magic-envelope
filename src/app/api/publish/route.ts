import { z } from "zod";
import { proofOf } from "@/lib/account/access.server";
import { cleanSoon } from "@/lib/cleanup.server";
import { refusal } from "@/lib/letter-size";
import { copyCardImages } from "@/lib/media.server";
import { Card, PublicGuest } from "@/lib/model";
import { limited } from "@/lib/ratelimit.server";
import { OWNER, browserOf, createCard, isLocked, loadCardForEdit, saveCard, wasKey } from "@/lib/store.server";

const Body = z.object({
  card: Card,
  id: z.string().regex(/^[\w-]{6,32}$/).optional(), // present when re-publishing
  key: z.string().min(16).max(64).optional(),
  // names only, never contacts. Without a name (the host only had a phone or an email), just the id of their link
  /** Pictures that other drafts in that browser show: if this letter stops showing one, it stays for them. */
  keep: z.array(z.string().max(100)).max(500).catch([]).default([]),
  guests: z.array(PublicGuest.extend({ name: z.string().trim().max(80) })).max(1000).default([]),
});

export async function POST(req: Request) {
  if (limited(req, "publish", 60, 60 * 60 * 1000)) return Response.json({ error: "rate" }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad" }, { status: 400 });
  cleanSoon();

  const { id, key, guests, keep } = parsed.data, who = browserOf(req);
  const proof = id ? await proofOf(req, id, key ?? "") : "";
  // its link is there and nothing here opens it: say so, instead of making another one behind their back
  const signIn = () => Response.json({ error: "signin" }, { status: 401 });
  if (id && proof !== OWNER && (!key || (await isLocked(id)))) return signIn();
  // a new edit link was made somewhere else. Making another letter would leave the guests with the one they can't change
  const old = () => Response.json({ error: "old" }, { status: 403 });
  if (id && key && proof !== OWNER && (await wasKey(id, key))) return old();
  // before anything is copied or written
  const tooBig = refusal(parsed.data.card);
  const error = tooBig && refusal(parsed.data.card, id ? await loadCardForEdit(id, proof) : null);
  if (error) return Response.json({ error }, { status: 400 });
  const { card, brought } = await copyCardImages(parsed.data.card);
  if (id && (await saveCard(id, card, proof, guests, { keep, who, brought }))) return Response.json({ id, key, card });
  if (id && proof !== OWNER && (await isLocked(id))) return signIn(); // its links were turned off this very moment
  if (id && key && (await wasKey(id, key))) return old();
  if (tooBig) return Response.json({ error: tooBig }, { status: 400 }); // deleted meanwhile
  // New, or the letter is gone, or the key isn't its own: a brand-new letter, with a new link.
  const made = await createCard(card, guests, "app", who, brought);
  return Response.json({ id: made.id, key: made.key, card });
}
