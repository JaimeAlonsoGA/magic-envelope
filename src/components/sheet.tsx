"use client";

import { Check } from "lucide-react";
import { useEffect, useEffectEvent, useRef, type ReactNode, type RefObject } from "react";
import { useUI } from "@/lib/locale";
import { onBack } from "@/lib/native";
import { SketchBox } from "./sketch";

type Props = {
  children: ReactNode; label: string;
  /** Escape: nothing is lost, it just steps out. */
  onClose: () => void;
  /** The last thing focused outside: by the time this mounts, a field inside may hold the focus. */
  from: RefObject<HTMLElement | null>;
};

/** Typing straight onto the envelope: the panel brings its options and leaves the cursor where it is. */
const writing = () => !!document.activeElement?.matches("[data-inline]");

/**
 * Bottom sheet, beside the canvas rather than over it (what it edits stays visible and tappable, so it
 * isn't modal). Focus moves in when it opens and back to what opened it when it closes.
 */
export function Sheet({ children, onClose, label, from, steady = false, title = false }: Props & {
  /** One height whatever it shows: it hangs from the bottom, so growing would move what was just tapped. */
  steady?: boolean;
  /** Its name on top, beside Done: what's below scrolls under neither and has the whole width. */
  title?: boolean;
}) {
  const ui = useUI();
  const close = useEffectEvent(onClose);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, opener = from.current;
    // a field inside may have taken focus already (autoFocus)
    if (!el.contains(document.activeElement) && !writing()) el.focus({ preventScroll: true });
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
    <div ref={box} role="dialog" aria-label={label} tabIndex={-1} data-panel
      className="no-print fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] outline-none sheet-in">
      <SketchBox seed="sheet" fill="var(--sheet)" fillStyle="solid" className="rounded-xl shadow-[0_-12px_40px_-12px_rgb(0_0_0/.35)]">
        {title && <p aria-hidden className="flex h-13 items-center px-4 pt-1 text-lg sm:px-5">{label}</p>}
        <div className={`@container ${title ? (steady ? "h-[calc(54dvh-3.25rem)]" : "max-h-[calc(54dvh-3.25rem)]") : "max-h-[52dvh]"} overflow-y-auto overscroll-contain ${title ? "p-4 pt-1 sm:px-5" : "p-4 pr-14 sm:p-5 sm:pr-16"}`}>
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

/**
 * The panel that is always there: beside the invitation on a wide screen, under the envelope on a phone
 * (inviting). When what it shows changes, focus moves to it and its name is read out; nothing holds the
 * focus in, and Escape goes back to where the person was.
 */
export function SidePanel({ children, onClose, label, shows, from, about, wide }: Props & {
  shows: string; wide: boolean;
  /** What the panel is about, on the canvas: Escape goes back to it rather than to the last thing touched. */
  about?: () => HTMLElement | null | undefined;
}) {
  const box = useRef<HTMLElement>(null);
  const was = useRef(shows);
  const left = useRef(false); // stepped out with Escape: what shows next must not call the focus back
  useEffect(() => {
    if (was.current === shows) return; // the first one is the page as it loaded
    was.current = shows;
    const el = box.current!;
    el.querySelector("[data-scroll]")?.scrollTo(0, 0);
    if (!left.current && !el.contains(document.activeElement) && !writing()) el.focus({ preventScroll: true });
    left.current = false;
  }, [shows]);
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const inside = box.current!.contains(document.activeElement);
    const back = about?.() ?? from.current;
    left.current = !!about?.();
    onClose();
    if (inside && back?.isConnected) back.focus({ preventScroll: true });
  });
  useEffect(() => {
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, []);
  const look = wide
    ? "sticky top-[4.5rem] self-start pb-4 pr-4"
    : "sheet-in relative z-10 mx-auto min-h-[70dvh] w-full max-w-2xl rounded-t-3xl border-t border-ink/10 bg-sheet shadow-[0_-12px_40px_-16px_rgb(0_0_0/.35)]";
  return (
    <section ref={box} aria-label={label} tabIndex={-1} data-panel className={`no-print outline-none ${look}`}>
      {wide ? (
        <SketchBox seed="side" fill="var(--sheet)" fillStyle="solid" className="rounded-xl shadow-[0_12px_40px_-20px_rgb(0_0_0/.35)]">
          <div data-scroll className="@container max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain p-5">{children}</div>
        </SketchBox>
      ) : <div className="@container px-4 pb-[max(4rem,env(safe-area-inset-bottom))] pt-6 sm:px-6">{children}</div>}
    </section>
  );
}
