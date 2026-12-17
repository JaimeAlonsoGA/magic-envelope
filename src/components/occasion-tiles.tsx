"use client";

import Link from "next/link";
import { useUI } from "@/lib/locale";
import type { Kind } from "@/lib/model";
import { OCCASION } from "@/lib/occasions";
import { OccasionPicker } from "./occasion-picker";

/** Seen before More: the four leads, then what people ask for most. */
const FIRST: Kind[] = ["event", "launch", "letter", "party", "meetup", "dinner", "birthday", "wedding", "baby"];

/** One tap picks the occasion. */
export function OccasionTiles({ href }: { href: (kind: Kind | "blank") => string }) {
  const ui = useUI();
  const tile = "flex h-full min-h-16 items-center gap-3 rounded-xl border border-dashed border-ink/25 bg-sheet/60 px-4 py-3 font-hand max-[359px]:gap-1.5 max-[359px]:px-2.5 text-lg leading-tight transition-colors hover:border-solid hover:border-ink/50 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";
  return (
    <OccasionPicker first={FIRST} list="grid w-full grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] gap-3 sm:grid-cols-3"
      item={(k) => <Link href={href(k)} className={tile}><span aria-hidden className="text-2xl">{OCCASION[k].emoji}</span> <span className="min-w-0 hyphens-auto break-words">{ui.kinds[k]}</span></Link>}
      after={<li className="sm:col-span-3"><Link href={href("blank")} className={`${tile} sm:justify-center`}><span aria-hidden className="text-2xl">📄</span> {ui.begin.blank}</Link></li>} />
  );
}
