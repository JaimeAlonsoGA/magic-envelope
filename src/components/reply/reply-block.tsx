"use client";

import { MailOpen, PenLine } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { useHydrated } from "@/lib/hooks";
import { createPortal } from "react-dom";
import type { Card } from "@/lib/model";
import { onePerson, signedBy } from "@/lib/reply";
import { keepFor, keptFor, sendReply, useExchange, type Draft, type Link as LetterLink } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { Actions } from "../actions";

const Writer = dynamic(() => import("./writer").then((m) => m.Writer), { ssr: false });

/** One thing to do after reading: reply. Later, in the browser that replied, whether there is an answer. */
export function ReplyBlock({ card, guestName, link, open: taking, action }: {
  card: Card; guestName?: string; /** Missing in the host's preview: it all works and nothing is sent. */ link?: LetterLink;
  /** Letters are taken through this link. */
  open: boolean; action: { className: string; style: CSSProperties };
}) {
  const t = REPLY_TEXT[card.lang], to = signedBy(card);
  const { letters, load } = useExchange(link);
  const [writing, setWriting] = useState<Draft | null>(null);
  const begun = useHydrated() && !writing && !!link && !!keptFor(link).draft?.text.trim();
  const last = letters?.at(-1);
  const mine = link && `/c/${link.id}/answer${link.g ? `?g=${link.g}` : ""}`;
  const start = () => setWriting({ text: "", name: guestName ?? "", ...(link ? keptFor(link).draft : {}) });
  if (!taking && !letters?.length) return null;
  return (
    <div className="no-print text-center" data-reply={last?.from ?? "none"} style={{ fontFamily: "var(--c-body)", fontSize: "calc(1rem * var(--c-body-scale))" }}>
      {last?.from === "host" ? (
        <div className="space-y-3">
          <p>{t.answered(onePerson(last.card.blocks.find((b) => b.type === "signature")?.text ?? ""))}</p>
          <Actions column><Link href={mine!} {...action}><MailOpen size={17} aria-hidden /> {t.open}</Link></Actions>
        </div>
      ) : last ? <p role="status">{t.replied} <Link href={mine!} className="inline-flex min-h-11 items-center underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-current">{t.yours}</Link></p>
        : taking && <Actions column><button type="button" {...action} onClick={start}><PenLine size={17} aria-hidden /> {begun ? t.edit : t.reply}</button></Actions>}
      {writing && createPortal(
        <Writer guest notify={link && { whatsapp: hostChat(card), link: `${location.origin}/e/${link.id}` }} card={card} lang={card.lang} to={to} draft={writing} onKeep={(d) => link && keepFor(link, { draft: d })} onSend={link && ((d) => sendReply(link, d))}
          onClose={(sent) => { setWriting(null); if (sent) void load(); }} />, document.body)}
    </div>
  );
}

/** PROTOTYPE: the host's WhatsApp, when their letter answers there. */
const hostChat = (card: Card) => { const b = card.blocks.find((x) => x.type === "rsvp"); return b?.type === "rsvp" && b.channel === "whatsapp" ? b.contacts.whatsapp || undefined : undefined; };
