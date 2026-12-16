"use client";

import { PencilLine, Plus } from "lucide-react";
import { useState } from "react";
import { useUI } from "@/lib/locale";
import type { Suggestion } from "@/lib/suggest";

const chip = "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-violet/60 bg-violet-soft/30 px-3.5 text-base text-ink transition-colors hover:border-solid hover:bg-violet-soft/60 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/** What's still missing, as things to tap: each goes straight to its field. Three at most; the rest on request. */
export function Suggestions({ list, onPick }: { list: Suggestion[]; onPick: (s: Suggestion) => void }) {
  const ui = useUI();
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  const shown = all ? list : list.slice(0, 3);
  return (
    <section aria-label={ui.editor.missing}>
      <p className="mb-1.5 text-sm text-muted">{ui.editor.missing}</p>
      <ul className="flex flex-wrap gap-2">
        {shown.map((s) => (
          <li key={s.blockId}>
            <button type="button" className={chip} onClick={() => onPick(s)}>{s.adds ? <Plus size={15} className="shrink-0 text-violet" aria-hidden /> : <PencilLine size={15} className="shrink-0 text-violet" aria-hidden />} {s.label}</button>
          </li>
        ))}
        {list.length > shown.length && (
          <li><button type="button" onClick={() => setAll(true)} className="inline-flex min-h-11 items-center px-2 text-base text-muted underline-offset-4 hover:text-ink hover:underline">{ui.editor.rest(list.length - shown.length)}</button></li>
        )}
      </ul>
    </section>
  );
}

/** Guests see an older version: says so, with the one tap that fixes it. Says nothing when they're up to date. */
export function Behind({ rsvpNew, busy, error, onUpdate }: { rsvpNew?: boolean; busy: boolean; error?: string | null; onUpdate: () => void }) {
  const ui = useUI();
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-highlight/70 px-4 py-2.5">
      <p className="min-w-0 flex-1 basis-52 leading-snug">{rsvpNew ? ui.editor.rsvpNew : ui.editor.behind}</p>
      <button type="button" onClick={onUpdate} disabled={busy}
        className="min-h-11 rounded-full bg-ink px-5 text-bg transition-transform active:scale-[.97] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet">
        {busy ? ui.editor.updating : ui.editor.update}
      </button>
      {error && <p className="basis-full text-wax">{error}</p>}
    </div>
  );
}
