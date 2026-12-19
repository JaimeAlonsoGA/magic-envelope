import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerPage } from "@/components/reply/answer-page";
import { repliesOn } from "@/lib/replies.server";
import { loadPublished } from "@/lib/store.server";
import { REPLY_TEXT } from "@/lib/ui-reply";

export const metadata: Metadata = { title: "Magic Envelope", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * What the host answered, for the browser that wrote to them. The page itself knows nothing: the letters come after,
 * with that browser's token, so the address is of no use to anyone else.
 */
export default async function Page({ params, searchParams }: PageProps<"/c/[id]/answer">) {
  const { id } = await params, { g } = await searchParams;
  const letter = await loadPublished(id, typeof g === "string" && /^[\w-]{4,16}$/.test(g) ? g : undefined);
  if (!letter || !repliesOn()) notFound();
  return <div lang={letter.card.lang}><AnswerPage link={{ id, g: letter.guestId }} lang={letter.card.lang} open={!letter.closed} words={REPLY_TEXT[letter.card.lang].nothing} /></div>;
}
