"use client";

import { Check } from "lucide-react";
import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";
import { useUI } from "@/lib/locale";
import { onBack } from "@/lib/native";
import { SketchBox } from "./sketch";

/**
 * Bottom sheet, beside the canvas rather than over it (what it edits stays visible and tappable, so it
 * isn't modal). Focus moves in when it opens and back to what opened it when it closes.
 */
export function Sheet({ children, onClose, label, from }: {
  children: ReactNode; onClose: () => void; label: string;
  /** The last thing focused outside: by the time the sheet mounts, a field inside may hold the focus. */
  from: RefObject<HTMLElement | null>;
}) {
  const ui = useUI();
  const close = useEffectEvent(onClose);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, opener = from.current;
    // a field inside may have taken focus already (autoFocus)
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", k);
    const off = onBack(() => (close(), true));
    return () => {
      removeEventListener("keydown", k);
      off();
      const at = document.activeElement;
      if (opener?.isConnected && (!at || at === document.body || el.contains(at))) opener.focus({ preventScroll: true });
    };
  }, [from]);
  return (
    <div ref={box} role="dialog" aria-label={label} tabIndex={-1}
      className="no-print fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] outline-none sheet-in">
      <SketchBox seed="sheet" fill="var(--sheet)" fillStyle="solid" className="rounded-xl shadow-[0_-12px_40px_-12px_rgb(0_0_0/.35)]">
        <div className="max-h-[52dvh] overflow-y-auto overscroll-contain p-4 pr-14 sm:p-5 sm:pr-16">
          {children}
        </div>
        <button type="button" aria-label={ui.done} title={ui.done} onClick={onClose}
          className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-lg text-violet hover:bg-ink/5 active:scale-90">
          <Check size={22} />
        </button>
      </SketchBox>
    </div>
  );
}
