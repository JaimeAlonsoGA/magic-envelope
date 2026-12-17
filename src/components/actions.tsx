"use client";

import { Children, useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";

/** The one width of buttons that stand under one another. */
const COLUMN = "grid-cols-[minmax(0,16rem)] justify-center";
const ALONE = "[&>[data-size=icon]]:flex-none [&>[data-size=icon]]:self-center [&>[data-size=icon]]:justify-self-center";

/**
 * Buttons that go together. Side by side they are as tall as each other; when their words don't fit in one line they
 * all go one under another, as wide as each other. Icon-only buttons keep their size.
 * `fill`: the group takes the whole width, shared out evenly (panels and dialogs). `column`: always one under another.
 */
export function Actions({ fill = false, column = false, className = "", children, ...rest }: HTMLAttributes<HTMLDivElement> & { fill?: boolean; column?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);
  const n = Children.toArray(children).length;
  // Measured again when there is more or less room or another button, not when one changes its words while it works
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || column) return;
    let room = -1;
    const measure = () => {
      const kids = [...el.children] as HTMLElement[], was = kids.map((k) => k.style.cssText);
      for (const k of kids) if (k.dataset.size !== "icon") k.style.cssText += ";width:max-content;max-width:none;flex:none;justify-self:start";
      const wide = kids.map((k) => k.getBoundingClientRect().width);
      kids.forEach((k, i) => { k.style.cssText = was[i]; });
      const gaps = (parseFloat(getComputedStyle(el).columnGap) || 0) * (kids.length - 1);
      setTall((fill ? Math.max(...wide) * kids.length : wide.reduce((a, b) => a + b, 0)) + gaps > el.clientWidth + 0.5);
    };
    const ro = new ResizeObserver(() => { if (el.clientWidth !== room) { room = el.clientWidth; measure(); } });
    room = el.clientWidth;
    measure();
    ro.observe(el);
    document.fonts?.addEventListener("loadingdone", measure); // a letter's own type arrives after its words
    return () => { ro.disconnect(); document.fonts?.removeEventListener("loadingdone", measure); };
  }, [n, fill, column]);
  const stacked = column || tall;
  return (
    <div ref={ref} data-actions={stacked ? "column" : "row"} {...rest}
      className={`w-full gap-2 ${ALONE} ${stacked ? `grid auto-rows-fr ${fill ? "grid-cols-1" : COLUMN}` : `flex items-stretch justify-center ${fill ? "[&>*]:min-w-0 [&>*]:flex-1" : ""}`} ${className}`}>
      {children}
    </div>
  );
}
