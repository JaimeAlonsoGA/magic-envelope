"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** false during SSR and hydration, true afterwards. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export const useOrigin = () => useSyncExternalStore(noop, () => location.origin, () => "");

/** A boolean that turns itself off after `ms` (for "copied!" ticks, armed delete buttons…). */
export function useFlash(ms = 1600) {
  const [on, setOn] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  const fire = () => {
    setOn(true);
    clearTimeout(t.current);
    t.current = setTimeout(() => setOn(false), ms);
  };
  return [on, fire, () => setOn(false)] as const;
}

/**
 * The tab's title and the page's language, for screens of the app itself: they render in the reader's
 * language, which the server doesn't know, so the document says so once it's on screen.
 */
export function usePageMeta(lang: string, title?: string) {
  useEffect(() => {
    const before = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = before; };
  }, [lang]);
  useEffect(() => {
    if (title) document.title = `${title} · Magic Envelope`;
  }, [title]);
}

/** Room for the invitation and the panel side by side (Tailwind's `lg`, so it follows the text size too). */
const WIDE = "(min-width: 64rem)";
const wideSub = (l: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", l);
  return () => m.removeEventListener("change", l);
};
export const useWide = () => useSyncExternalStore(wideSub, () => matchMedia(WIDE).matches, () => false);

/** The browser's own bar in this page's colour, and back to the site's when it goes. */
export function useThemeColor(color?: string) {
  useEffect(() => {
    if (!color) return;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => [m, m.content] as const);
    metas.forEach(([m]) => { m.content = color; });
    return () => metas.forEach(([m, was]) => { m.content = was; });
  }, [color]);
}
