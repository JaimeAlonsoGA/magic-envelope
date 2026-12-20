"use client";

import { MailOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { asksReply } from "@/lib/blocks";
import { useLang } from "@/lib/locale";
import type { Draft } from "@/lib/model";
import { seenLetters } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";

type Status = { id: string; at: number; last: "guest" | "host" };

/**
 * Letters written back that the host hasn't opened on this device, newest first. Read when the page opens and when
 * the host comes back to it. Nothing is opened to know it.
 */
export function useNewLetters(draft: Draft) {
  const { publishedId: id, editKey: key = "" } = draft, own = !!key || !!draft.saved, asks = asksReply(draft.card);
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    if (!id || !own || !asks) return;
    let on = true;
    const load = async () => {
      const r = await fetch(`/api/card/${id}/replies`, { headers: { "x-edit-key": key }, cache: "no-store" }).catch(() => null);
      const got = r?.ok ? ((await r.json()) as { letters: Status[] }).letters : null;
      if (!on || !got) return;
      const seen = seenLetters();
      setFresh(got.filter((l) => l.last === "guest" && (seen[l.id] ?? 0) < l.at).map((l) => l.id));
    };
    const first = setTimeout(load, 0);
    const back = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", back);
    return () => { on = false; clearTimeout(first); document.removeEventListener("visibilitychange", back); };
  }, [id, key, own, asks]);
  return fresh;
}

/** "1 new letter", straight to it. Nothing when there's none. `small`: on a tile of the home page. */
export function NewLetters({ draft, small = false, fresh: known }: { draft: Draft; small?: boolean; /** Already read by whoever shows it. */ fresh?: string[] }) {
  const lang = useLang(), t = REPLY_TEXT[lang], own = useNewLetters(known ? { ...draft, publishedId: undefined } : draft), fresh = known ?? own;
  if (!fresh.length) return null;
  return (
    <Link href={`/edit/${draft.id}/reply/${fresh[0]}`} data-new-letters={fresh.length}
      className={`relative z-[1] inline-flex items-center gap-1.5 rounded-full bg-wax font-hand leading-none text-on-wax shadow-sm transition-transform hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet motion-reduce:transition-none ${small ? "min-h-8 px-2.5 text-sm" : "min-h-10 px-3.5 text-base"}`}>
      <MailOpen size={small ? 14 : 17} aria-hidden />
      {/* in a narrow header, the count alone; the words are still there for a screen reader */}
      {small ? t.fresh(fresh.length) : <><span aria-hidden className="sm:hidden">{fresh.length}</span><span className="max-sm:sr-only">{t.fresh(fresh.length)}</span></>}
    </Link>
  );
}
