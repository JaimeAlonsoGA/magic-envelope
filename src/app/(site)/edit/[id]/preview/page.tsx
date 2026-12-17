"use client";

import { ArrowLeft, RotateCcw, Send } from "lucide-react";
import { use, useState } from "react";
import { backdrop } from "@/lib/backdrop";
import { Reveal } from "@/components/card/reveal";
import { NoDraft } from "@/components/no-draft";
import { SketchButton, SketchLink } from "@/components/sketch";
import { exampleGuest, useDraft } from "@/lib/drafts";
import { cardStyle } from "@/lib/envelope";
import { useHydrated, useOrigin, usePageMeta, useThemeColor } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";

/**
 * View as guest: exactly what opens from the link, envelope included, addressed to the first guest on the
 * list. Replying here shows how it goes but saves nothing.
 */
export default function PreviewPage({ params }: PageProps<"/edit/[id]/preview">) {
  const ui = useUI();
  const lang = useLang();
  const hydrated = useHydrated();
  const { id } = use(params);
  const [draft] = useDraft(id);
  const origin = useOrigin();
  const [take, setTake] = useState(0); // replay: seals the envelope again
  usePageMeta(lang, ui.editor.asGuest);
  useThemeColor(draft ? backdrop(cardStyle(draft.card)).color : undefined);
  if (!hydrated) return <div className="min-h-dvh" aria-busy />;
  if (!draft) return <NoDraft />;

  const card = draft.card;
  const guest = exampleGuest(draft);
  const shareUrl = draft.publishedId ? `${origin}/c/${draft.publishedId}${guest ? `?g=${guest.id}` : ""}` : origin;
  const solid = "rounded-md bg-bg/95";

  return (
    <div className="min-h-dvh">
      <header className="no-print fixed inset-x-0 top-0 z-40 flex flex-wrap items-center justify-end gap-2 px-3 pb-2 pt-[max(.5rem,env(safe-area-inset-top))]">
        <h1 className="sr-only">{guest ? ui.editor.guestNow(guest.name) : ui.editor.guestAny}</h1>
        <SketchLink href={`/edit/${id}`} seed="back" className={`mr-auto ${solid}`}><ArrowLeft size={18} aria-hidden /> {ui.editor.backToEdit}</SketchLink>
        <SketchButton size="icon" seed="replay" aria-label={ui.replay} title={ui.replay} className={`shrink-0 ${solid}`} onClick={() => setTake(take + 1)}><RotateCcw size={18} aria-hidden /></SketchButton>
        <SketchLink href={`/edit/${id}/invite`} seed="invite" tone="wax" className={solid}><Send size={18} aria-hidden /> {ui.editor.invite}</SketchLink>
      </header>
      <div lang={card.lang}>
        <Reveal key={`${guest?.id ?? "-"}:${take}`} card={card} guestName={guest?.name} shareUrl={shareUrl} bare />
      </div>
    </div>
  );
}
