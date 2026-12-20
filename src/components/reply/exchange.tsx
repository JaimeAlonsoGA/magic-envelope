"use client";

import { ArrowLeft, Download, Loader2, PenLine } from "lucide-react";
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { backdrop } from "@/lib/backdrop";
import { cardStyle } from "@/lib/envelope";
import { useThemeColor } from "@/lib/hooks";
import type { Lang, ReplyLetter, Side } from "@/lib/model";
import { saveFile } from "@/lib/native";
import type { Draft, SendResult, Sent } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { Reveal } from "../card/reveal";
import { slug, useLetterImages } from "../export-stage";
import { Actions } from "../actions";
import { SketchButton, SketchLink } from "../sketch";
import { Writer } from "./writer";

const nameOf = (l: ReplyLetter) => { const b = l.card.blocks.find((x) => x.type === "signature"); return b?.type === "signature" ? b.text : ""; };

/**
 * One letter of an exchange, opened like any other, with what can be done below it: answer, keep it, go back to the
 * ones before. Letters, one at a time: it isn't a chat. The same for both sides.
 */
export function Exchange({ letters, me, lang, back, backLabel, canWrite, draft, onKeep, onSend, onSent, more, chat, onAsk, answerHref }: {
  letters: ReplyLetter[]; me: Side; lang: Lang; back: string; backLabel: string; canWrite: boolean;
  draft: () => Draft; onKeep: (d: Draft) => void; onSend: (d: Draft) => Promise<[SendResult, Sent]>; onSent: () => void;
  more?: ReactNode;
  /** Where to tell them, and the guest's way to hear back: see Writer. */
  chat?: string; onAsk?: (email: string) => Promise<boolean>;
  /** Answering happens elsewhere (the owner, on a device opened with a key): there. */
  answerHref?: string;
}) {
  const t = REPLY_TEXT[lang];
  // theirs first: what was just said to me
  const [at, setAt] = useState(() => letters.findLastIndex((l) => l.from !== me));
  const [writing, setWriting] = useState<Draft | null>(null);
  const { stage, render, busy } = useLetterImages();
  const now = letters[at] ?? letters[letters.length - 1], name = nameOf(now), mine = now.from === me;
  const color = backdrop(cardStyle(now.card));
  useThemeColor(color.color);
  const title = (l: ReplyLetter) => (l.from === me ? t.yours : t.theirs(nameOf(l)));
  const day = (l: ReplyLetter) => new Date(l.at).toLocaleDateString(lang, { day: "numeric", month: "short" });
  const turn = canWrite && letters.at(-1)!.from !== me;
  return (
    <>
      <h1 className="sr-only">{mine ? t.yours : t.from(name)}</h1>
      <Reveal key={at} card={now.card} shareUrl="" tools={
        <div className="flex w-full flex-col items-center gap-3">
          <Actions>
            {turn && <SketchButton tone="primary" seed="answer" onClick={() => setWriting(draft())}><PenLine size={18} aria-hidden /> {me === "host" ? t.answer : t.reply}</SketchButton>}
            {!turn && answerHref && letters.at(-1)!.from !== me && <SketchLink href={answerHref} tone="primary" seed="answer"><PenLine size={18} aria-hidden /> {me === "host" ? t.answer : t.reply}</SketchLink>}
            <SketchLink href={back} seed="back"><ArrowLeft size={18} aria-hidden /> {backLabel}</SketchLink>
            <SketchButton size="icon" seed="keep" aria-label={t.keep} title={t.keep} disabled={busy} onClick={() => void render(now.card, location.origin, undefined, "jpeg").then((b) => saveFile(`${slug(name)}.jpg`, b)).catch(() => {})}>
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Download size={18} aria-hidden />}
            </SketchButton>
          </Actions>
          {letters.length > 1 && (
            <ul aria-label={t.letters} className="flex flex-wrap justify-center gap-x-4 font-hand">
              {letters.map((l, i) => (
                <li key={i}><button type="button" aria-current={i === at || undefined} onClick={() => { scrollTo(0, 0); setAt(i); }}
                  className="min-h-11 rounded-md px-1 underline decoration-dotted underline-offset-4 aria-[current]:font-bold aria-[current]:no-underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-current">{title(l)} · {day(l)}</button></li>
              ))}
            </ul>
          )}
          {more}
        </div>
      } />
      {stage}
      {writing && createPortal(
        <Writer guest={me === "guest"} card={letters.at(-1)!.card} lang={lang} to={nameOf(letters.at(-1)!)} draft={writing} onKeep={onKeep} onSend={onSend} chat={chat} onAsk={onAsk}
          onClose={(sent) => { setWriting(null); if (sent) onSent(); }} />, document.body)}
    </>
  );
}

/** A quiet thing to do under a letter. */
export const quietOver = "inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-left font-hand text-base hover:underline underline-offset-4 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-current";
