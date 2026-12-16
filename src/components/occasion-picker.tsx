"use client";

import { Search } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { useUI } from "@/lib/locale";
import { KINDS, type Kind } from "@/lib/model";
import { GROUPS, OCCASION, matches } from "@/lib/occasions";
import { MoreButton } from "./expand";

/**
 * Every occasion without a wall of them: the first few, and behind More the rest by group, with a box that finds
 * one by any of its names ("cumple", "BBQ", "bridesmaid"). `item` draws one choice; the lists' look is the caller's.
 */
export function OccasionPicker({ first, item, list, after, center = false }: { first: Kind[]; item: (k: Kind) => ReactNode; list: string; after?: ReactNode; center?: boolean }) {
  const ui = useUI();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const id = useId();
  const found = typed.trim() ? KINDS.filter((k) => matches(k, ui.kinds[k], typed)) : null;
  const items = (kinds: Kind[]) => <ul className={list}>{kinds.map((k) => <li key={k}>{item(k)}</li>)}</ul>;
  return (
    <div className="w-full">
      <ul className={list}>{first.map((k) => <li key={k}>{item(k)}</li>)}{after}</ul>
      <div className={`mt-2 ${center ? "text-center" : ""}`}><MoreButton open={open} onClick={() => setOpen(!open)} controls={id} className="px-3 text-muted" /></div>
      <div id={id} hidden={!open} className="mt-2 space-y-6">
        <label className={`flex min-h-11 items-center gap-2 rounded-full border border-ink/30 bg-sheet px-4 focus-within:border-violet focus-within:ring-2 focus-within:ring-violet/25 ${center ? "mx-auto max-w-sm" : ""}`}>
          <Search size={18} className="shrink-0 text-muted" aria-hidden /><span className="sr-only">{ui.begin.find}</span>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={ui.begin.find} className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted" />
        </label>
        <div role="status" className="empty:hidden">{found?.length === 0 && <p className={center ? "text-center" : ""}>{ui.begin.none}</p>}</div>
        {found ? found.length > 0 && items(found) : GROUPS.filter((g) => g !== "leads").map((g) => {
          const kinds = KINDS.filter((k) => OCCASION[k].group === g && !first.includes(k));
          return (
            <section key={g} aria-labelledby={`${id}-${g}`}>
              <h3 id={`${id}-${g}`} className={`mb-2 text-base text-muted ${center ? "text-center" : ""}`}>{ui.begin.groups[g]}</h3>
              {items(kinds)}
            </section>
          );
        })}
      </div>
    </div>
  );
}
