"use client";

import { Loader2 } from "lucide-react";
import { useLang } from "@/lib/locale";
import { ACCOUNT_TEXT } from "@/lib/ui-account";

/**
 * Google's button as its brand rules draw it (developers.google.com/identity/branding-guidelines): their light one,
 * with their G, their font, colours and margins. It's the one button here that isn't drawn by hand, on purpose. It is
 * as wide as the one it's with, and as tall as ours, with the G and the words at their own size.
 */
export function GoogleButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  const a = ACCOUNT_TEXT[useLang()];
  return (
    <button type="button" aria-disabled={busy} onClick={onClick}
      className="google-button flex min-h-11 w-full select-none items-center justify-center gap-2.5 rounded border border-[#747775] bg-white px-3 py-1.5 text-[#1f1f1f] hover:bg-[#f8faff] active:bg-[#eef3fd] aria-disabled:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-dashed focus-visible:outline-violet">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {busy ? <Loader2 size={20} className="shrink-0 animate-spin" aria-hidden /> : <img src="/google-g.png" alt="" width={20} height={20} className="h-5 w-5 shrink-0" />}
      <span>{a.google}</span>
    </button>
  );
}
