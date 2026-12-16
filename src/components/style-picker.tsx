"use client";

import { Check } from "lucide-react";
import { useId, useState } from "react";
import { useLang, useUI } from "@/lib/locale";
import { STYLES, STYLE_GROUPS, STYLE_IDS, resolveStyle, styleName, type StyleId } from "@/lib/styles";
import { MoreButton } from "./expand";
import { StyleSwatch } from "./style-swatch";

/**
 * Forty-odd looks, six at a time: the ones that suit the occasion (and the one in use), the rest behind More, kept
 * together by mood. Each is drawn as it looks, so its name waits in the tooltip; a swatch nobody opens loads no font.
 */
export function StylePicker({ suggested, value, onPick, grid }: { suggested: StyleId[]; value: StyleId; onPick: (id: StyleId) => void; grid: string }) {
  const ui = useUI();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  // the style it opened with stays in sight; picking another one doesn't reshuffle the list under the finger
  const [first] = useState(() => (suggested.includes(value) ? suggested : [value, ...suggested.slice(0, -1)]));
  const id = useId();
  const option = (s: StyleId) => {
    const on = value === s;
    return (
      <button key={s} type="button" aria-pressed={on} aria-label={styleName(s, lang)} title={styleName(s, lang)} onClick={() => onPick(s)}
        className="group relative min-w-0 rounded-[6px] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-violet">
        <span className={`block rounded-[6px] outline-2 outline-offset-2 transition ${on ? "outline outline-violet" : "outline-transparent group-hover:outline group-hover:outline-ink/25"}`}>
          <StyleSwatch s={resolveStyle(s)} className="aspect-[4/3] text-base" />
        </span>
        {on && <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-violet text-on-violet"><Check size={13} aria-hidden /></span>}
      </button>
    );
  };
  return (
    <section role="group" aria-label={ui.theme}>
      <div className={grid}>{first.map(option)}</div>
      <MoreButton open={open} onClick={() => setOpen(!open)} controls={id} className="mt-2" label={ui.moreStyles} />
      <div id={id} className={open ? "space-y-4 pt-1" : "hidden"}>
        {STYLE_GROUPS.map((g) => (
          <div key={g} role="group" aria-labelledby={`${id}-${g}`}>
            <p id={`${id}-${g}`} className="mb-1.5 text-sm text-muted">{ui.styleGroups[g]}</p>
            <div className={grid}>{STYLE_IDS.filter((s) => STYLES[s].group === g && !first.includes(s)).map(option)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
