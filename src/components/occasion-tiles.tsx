"use client";

import Link from "next/link";
import { KIND_EMOJI } from "@/lib/blocks";
import { useUI } from "@/lib/locale";
import { KINDS, type Kind } from "@/lib/model";

/** What people celebrate first; a plain letter isn't a celebration, so it closes the list. */
export const OCCASIONS_FIRST: Kind[] = [...KINDS.filter((k) => k !== "letter"), "letter"];

/** One tap picks the occasion. */
export function OccasionTiles({ href }: { href: (kind: Kind | "blank") => string }) {
  const ui = useUI();
  const tile = "flex min-h-16 items-center gap-3 rounded-xl border border-dashed border-ink/25 bg-sheet/60 px-4 py-3 font-hand max-[359px]:gap-1.5 max-[359px]:px-2.5 text-lg leading-tight transition-colors hover:border-solid hover:border-ink/50 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";
  return (
    <ul className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-3 sm:grid-cols-3">
      {OCCASIONS_FIRST.map((k) => (
        <li key={k}><Link href={href(k)} className={`${tile} h-full`}><span aria-hidden className="text-2xl">{KIND_EMOJI[k]}</span> {ui.kinds[k]}</Link></li>
      ))}
      <li className="sm:col-span-3"><Link href={href("blank")} className={`${tile} h-full sm:justify-center`}><span aria-hidden className="text-2xl">📄</span> {ui.begin.blank}</Link></li>
    </ul>
  );
}
