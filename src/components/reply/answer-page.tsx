"use client";

import { Flag } from "lucide-react";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/model";
import { askToHear, forgetKey, keepFor, keptFor, keyFor, keyFromHash, readKeyed, sawLetter, sendReply, useExchange, type Keyed, type Link } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { SketchLink } from "../sketch";
import { Exchange, quietOver } from "./exchange";

/**
 * An exchange over a letter: the browser that wrote it, or anyone with the key a notice brought (`#k=…`), on any
 * device. A key the owner was sent opens it for them to read; they answer where their letter is.
 */
export function AnswerPage({ link, lang, open, words }: { link: Link; lang: Lang; open: boolean; words: string }) {
  const t = REPLY_TEXT[lang];
  const [host, setHost] = useState<Keyed | null | undefined>(undefined);
  // before the exchange is read: the key in the address is what it's read with
  useEffect(() => {
    const k = keyFromHash(link.id);
    const w = setTimeout(async () => {
      const got = k ? await readKeyed(link.id, k) : null;
      if (got?.me !== "host") return setHost(null);
      forgetKey(link.id); // the owner's: not what the letter's own page answers with
      setHost(got);
      const last = got.letters.findLast((l) => l.from === "guest");
      if (last && got.thread) sawLetter(got.thread, last.at);
    }, 0);
    return () => clearTimeout(w);
  }, [link.id]);
  if (host === undefined) return <div className="min-h-dvh" aria-busy />;
  if (host) return <Exchange letters={host.letters} me="host" lang={lang} back={`/c/${link.id}`} backLabel={t.back} canWrite={false} answerHref={`/e/${link.id}?r=${host.thread}`}
    draft={() => ({ text: "", name: "" })} onKeep={() => {}} onSend={async () => ["closed", {}]} onSent={() => {}} />;
  return <Guest link={link} lang={lang} open={open} words={words} />;
}

function Guest({ link, lang, open, words }: { link: Link; lang: Lang; open: boolean; words: string }) {
  const t = REPLY_TEXT[lang], { letters, load } = useExchange(link);
  const [report, setReport] = useState<"" | "done" | "failed">("");
  const back = `/c/${link.id}${link.g ? `?g=${link.g}` : ""}`;
  if (letters === undefined) return <div className="min-h-dvh" aria-busy />;
  if (!letters?.length) return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center font-hand">
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      <h1 className="text-2xl">{words}</h1>
      <SketchLink href={back} tone="primary">{t.back}</SketchLink>
    </main>
  );
  const tell = async () => {
    const k = keptFor(link).n ? null : keyFor(link.id);
    const r = await fetch(`/api/reply?id=${link.id}`, { method: "PUT", headers: k ? { "x-reply-key": k } : { "x-reply-token": keptFor(link).token } }).catch(() => null);
    setReport(r?.ok ? "done" : "failed");
  };
  return <Exchange letters={letters} me="guest" lang={lang} back={back} backLabel={t.back} canWrite={open}
    draft={() => ({ text: "", name: mine(letters), ...keptFor(link).draft })} onKeep={(d) => keepFor(link, { draft: d })} onSend={(d) => sendReply(link, d)} onSent={() => void load()}
    onAsk={(e) => askToHear(link, e)}
    more={<div className="text-center">
      {report !== "done" && letters.some((l) => l.from === "host") && <button type="button" className={quietOver} onClick={() => void tell()}><Flag size={16} aria-hidden /> {t.report}</button>}
      <p role="status" className="font-hand empty:hidden">{report === "done" ? t.reported : report === "failed" ? t.failed : null}</p>
    </div>} />;
}
/** The name they signed with before. */
const mine = (letters: NonNullable<ReturnType<typeof useExchange>["letters"]>) => { const b = letters.findLast((l) => l.from === "guest")?.card.blocks.find((x) => x.type === "signature"); return b?.type === "signature" ? b.text : ""; };
