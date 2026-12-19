"use client";

import Link from "next/link";
import { useState } from "react";
import { envelopeOf } from "@/lib/envelope";
import { useLang } from "@/lib/locale";
import { SHARED_LINK, type Guest, type ReplyEntry } from "@/lib/model";
import { seenLetters } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { EnvelopeBack } from "../craft";

/** The letters people wrote back, as they arrived: closed, with the name on them. And the links that take no more. */
export function Letters({ list, closed, guests, draftId, onAllow }: { list: ReplyEntry[]; closed: string[]; guests: Guest[]; draftId: string; onAllow: (link: string) => void }) {
  const lang = useLang(), t = REPLY_TEXT[lang];
  const [seen] = useState(seenLetters);
  const name = (id: string) => guests.find((g) => g.id === id)?.name.trim();
  // only links that still exist: a guest taken off the list has none
  const shut = closed.filter((l) => l === SHARED_LINK || guests.some((g) => g.id === l));
  if (!list.length && !shut.length) return null;
  return (
    <section aria-labelledby="letters" className="space-y-3 border-t border-dashed border-ink/15 pt-4">
      <h2 id="letters" className="text-2xl leading-tight">{t.letters}</h2>
      {list.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 @md:grid-cols-3">
          {list.map((r) => {
            const fresh = r.last === "guest" && (seen[r.id] ?? 0) < r.at;
            return (
              <li key={r.id}>
                <Link href={`/edit/${draftId}/reply/${r.id}`} aria-label={`${t.openFrom(r.name)}${fresh ? ` · ${t.isNew}` : ""}`} data-letter={r.name}
                  className="group block rounded-md focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
                  <span aria-hidden className="block transition-transform duration-200 [filter:drop-shadow(0_3px_5px_rgb(0_0_0/.16))] group-hover:-translate-y-1 [&_span]:!text-[.7rem]"><EnvelopeBack env={envelopeOf(r.cover)} /></span>
                  <span className="mt-2 block truncate text-lg leading-tight">{r.name}</span>
                  <span className="block text-sm text-muted">{fresh ? <strong className="text-wax">{t.isNew}</strong> : r.last === "host" ? t.youAnswered : null}{(fresh || r.last === "host") && " · "}{new Date(r.at).toLocaleDateString(lang, { day: "numeric", month: "short" })}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {shut.map((l) => (
        <p key={l} className="text-base text-muted">{l === SHARED_LINK ? t.stoppedShared : t.stopped(name(l) || "…")}{" "}
          <button type="button" onClick={() => onAllow(l)} className="min-h-11 text-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">{t.allow}</button>
        </p>
      ))}
    </section>
  );
}
