"use client";

import { listTitle } from "@/lib/blocks";
import { labelOf } from "@/lib/guests";
import { useLang } from "@/lib/locale";
import type { Draft } from "@/lib/model";
import { ACCOUNT_TEXT } from "@/lib/ui-account";

/** What will be saved, by its name and how many people are in it. Whatever isn't theirs, they leave out. */
export function PickLetters({ list, picked, onPick, label }: { list: Draft[]; picked: string[]; onPick: (ids: string[]) => void; label: string }) {
  const a = ACCOUNT_TEXT[useLang()];
  return (
    <fieldset>
      <legend className="text-base text-muted">{label}</legend>
      <ul className="max-h-56 overflow-y-auto overscroll-contain">
        {list.map((d) => {
          const n = d.guests?.filter((g) => labelOf(g)).length ?? 0;
          return (
            <li key={d.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--violet)]" checked={picked.includes(d.id)} onChange={(e) => onPick(e.target.checked ? [...picked, d.id] : picked.filter((x) => x !== d.id))} />
                <span className="min-w-0 leading-tight [overflow-wrap:anywhere]">{listTitle(d.card)}{n > 0 && <span className="text-muted"> · {a.people(n)}</span>}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
