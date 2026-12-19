import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Reveal } from "@/components/card/reveal";
import { backdrop } from "@/lib/backdrop";
import { cardTitle } from "@/lib/blocks";
import { cardStyle } from "@/lib/envelope";
import { t } from "@/lib/i18n";
import { envelopeLine } from "@/lib/mail";
import { repliesOn } from "@/lib/replies.server";
import { SITE_URL } from "@/lib/site";
import { loadPublished } from "@/lib/store.server";

const get = cache(loadPublished);
const guestParam = (v: string | string[] | undefined) => (typeof v === "string" && /^[\w-]{4,16}$/.test(v) ? v : undefined);

export async function generateMetadata({ params, searchParams }: PageProps<"/c/[id]">): Promise<Metadata> {
  const data = await get((await params).id, guestParam((await searchParams).g));
  if (!data) return {};
  const { id } = await params;
  const g = guestParam((await searchParams).g);
  const { card, guestName, guestId } = data;
  const to = envelopeLine(card, guestName);
  const title = cardTitle(card, guestName);
  const description = `✉ ${to || t(card.lang).guest.mail.forYou}`;
  // the link's own preview: this guest's envelope, not the site's
  // `v` is the letter's revision, so a chat that cached a failed or stale preview fetches this one.
  const q = new URLSearchParams();
  if (guestId && g) q.set("g", g);
  if (data.updatedAt) q.set("v", String(data.updatedAt));
  const qs = q.toString();
  const image = { url: `${SITE_URL}/c/${id}/preview.png${qs ? `?${qs}` : ""}`, type: "image/png", width: 1200, height: 630, alt: to || title };
  return {
    title,
    description,
    robots: { index: false, follow: false }, // invitations are private-by-link
    openGraph: { type: "website", title, description, url: `${SITE_URL}/c/${id}${guestId ? `?g=${g}` : ""}`, siteName: "Magic Envelope", locale: card.lang, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** The browser's own bar takes the colour behind the envelope. */
export async function generateViewport({ params, searchParams }: PageProps<"/c/[id]">): Promise<Viewport> {
  const data = await get((await params).id, guestParam((await searchParams).g));
  return data ? { themeColor: backdrop(cardStyle(data.card)).color } : {};
}

/** `/c/<id>` is the generic letter; `/c/<id>?g=<guest>` is that guest's own, addressed letter. */
export default async function CardPage({ params, searchParams }: PageProps<"/c/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const g = guestParam(sp.g);
  const data = await get(id, g);
  if (!data) notFound();
  const shareUrl = `${SITE_URL}/c/${id}${data.guestId ? `?g=${g}` : ""}`;
  return <div lang={data.card.lang}><Reveal card={data.card} guestName={data.guestName} shareUrl={shareUrl} print={sp.print === "1"} rsvpKey={{ id, g: data.guestId, messagesHost: data.messagesHost, replies: repliesOn() && !data.closed }} /></div>;
}
