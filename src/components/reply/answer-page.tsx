"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import type { Lang } from "@/lib/model";
import { keepFor, keptFor, sendReply, useExchange, type Link } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { SketchLink } from "../sketch";
import { Exchange, quietOver } from "./exchange";

export function AnswerPage({ link, lang, open, words }: { link: Link; lang: Lang; open: boolean; words: string }) {
  const t = REPLY_TEXT[lang], { letters, load } = useExchange(link);
  const [report, setReport] = useState<"" | "done" | "failed">("");
  const back = `/c/${link.id}${link.g ? `?g=${link.g}` : ""}`;
  if (letters === undefined) return <div className="min-h-dvh" aria-busy />;
  if (!letters?.some((l) => l.from === "host")) return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center font-hand">
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      <h1 className="text-2xl">{words}</h1>
      <SketchLink href={back} tone="primary">{t.back}</SketchLink>
    </main>
  );
  const tell = async () => {
    const r = await fetch(`/api/reply?id=${link.id}`, { method: "PUT", headers: { "x-reply-token": keptFor(link).token } }).catch(() => null);
    setReport(r?.ok ? "done" : "failed");
  };
  return <Exchange key={letters.length} letters={letters} me="guest" lang={lang} back={back} backLabel={t.back} canWrite={open}
    draft={() => ({ text: "", name: mine(letters), ...keptFor(link).draft })} onKeep={(d) => keepFor(link, { draft: d })} onSend={(d) => sendReply(link, d)} onSent={() => void load()}
    more={<div className="text-center">
      {report !== "done" && <button type="button" className={quietOver} onClick={() => void tell()}><Flag size={16} aria-hidden /> {t.report}</button>}
      <p role="status" className="font-hand empty:hidden">{report === "done" ? t.reported : report === "failed" ? t.failed : null}</p>
    </div>} />;
}
/** The name they signed with before. */
const mine = (letters: NonNullable<ReturnType<typeof useExchange>["letters"]>) => { const b = letters.findLast((l) => l.from === "guest")?.card.blocks.find((x) => x.type === "signature"); return b?.type === "signature" ? b.text : ""; };
