"use client";

import { Check, Copy } from "lucide-react";
import { useFlash } from "@/lib/hooks";
import { useUI } from "@/lib/locale";
import { copy } from "@/lib/native";

function Wording({ text }: { text: string }) {
  const ui = useUI();
  const [copied, flash] = useFlash();
  return (
    <li className="flex flex-col rounded-xl border border-dashed border-ink/20 bg-sheet/60 p-5 pb-2">
      <p className="break-words text-lg leading-relaxed">{text}</p>
      <button type="button" onClick={() => copy(text).then((ok) => ok && flash())}
        className="-ml-2 mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-md px-2 font-hand text-base text-muted hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
        {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} <span aria-live="polite">{copied ? ui.copied : ui.copyShort}</span>
      </button>
    </li>
  );
}

/** Ready-made words for an occasion, one tap from the clipboard. */
export function Wordings({ items, className = "" }: { items: readonly string[]; className?: string }) {
  return <ul className={`grid gap-4 ${className}`}>{items.map((text) => <Wording key={text} text={text} />)}</ul>;
}
