"use client";

import { Contact, Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { hasContacts, homeCountry, parsePeople, pickContacts } from "@/lib/guests";
import { useHydrated } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Guest } from "@/lib/model";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { SketchButton } from "../sketch";

/**
 * One box for everyone: a name typed, a list pasted, rows from a spreadsheet. Enter or a paste adds what it
 * understands to the list; what it doesn't stays in the box, to be fixed.
 * The text lives in the box itself, not in state: dictation and suggestions arrive without a key, and the page being
 * drawn again at that moment, as it does while it loads, would put back what there was before.
 */
export function GuestBox({ onAdd }: { onAdd: (more: Guest[]) => void }) {
  const ui = useUI();
  const t = INVITE_TEXT[useLang()];
  const [lines, setLines] = useState(1);
  const [bad, setBad] = useState(false);
  const contacts = useHydrated() && hasContacts();
  const box = useRef<HTMLTextAreaElement>(null);
  const hint = useId();

  const add = (from: string) => {
    if (!from.trim()) { box.current?.focus(); return; }
    const r = parsePeople(from, homeCountry());
    if (r.guests.length) onAdd(r.guests);
    if (box.current) box.current.value = r.unread.join("\n");
    setLines(r.unread.length);
    setBad(r.unread.length > 0);
    box.current?.focus();
  };

  return (
    <div>
      <form className="flex flex-wrap items-end gap-x-2 gap-y-2" onSubmit={(e) => { e.preventDefault(); add(box.current?.value ?? ""); }}>
        <div className="min-w-0 flex-[999_1_9rem]">
          <textarea ref={box} aria-label={t.ph} aria-invalid={bad || undefined} aria-describedby={bad ? hint : undefined} placeholder={t.ph} rows={Math.min(8, Math.max(1, lines))}
            autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="done" className="field block min-h-11 resize-none text-lg leading-snug"
            onChange={(e) => { setLines(e.target.value.split("\n").length); if (!e.target.value.trim()) setBad(false); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); add(e.currentTarget.value); } }}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData("text/plain");
              // a list goes straight in; one name lands in the box, to be finished
              if (!/[\n\t]/.test(pasted.trim())) return;
              e.preventDefault();
              const text = e.currentTarget.value;
              add(text.trim() ? `${text}\n${pasted}` : pasted);
            }} />
        </div>
        <SketchButton type="submit" tone="primary" seed="add-guest" className="grow"><Plus size={18} aria-hidden /> {ui.invite.add}</SketchButton>
      </form>
      {bad && <p id={hint} role="alert" className="mt-1 text-sm text-wax">{t.unread}</p>}
      {contacts && (
        <button type="button" onClick={() => void pickContacts().then((g) => g.length && onAdd(g))} className="inline-flex min-h-11 items-center gap-1.5 text-base text-violet underline-offset-4 hover:underline">
          <Contact size={16} aria-hidden /> {ui.invite.contacts}
        </button>
      )}
    </div>
  );
}
