"use client";

import { Check, Contact, Plus, UsersRound } from "lucide-react";
import { nanoid } from "nanoid";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { hasContacts, homeCountry, parsePeople, pickContacts } from "@/lib/guests";
import { useHydrated } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Guest } from "@/lib/model";
import { asGuest, letterIndex, search, type Person } from "@/lib/people-book";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { SketchButton } from "../sketch";

/** What the fields hold, as people: a name and its contact, or a list. */
const textOf = (name: string, contact: string) => (contact.trim() ? `${name.replace(/[,;]\s*$/, "")}, ${contact}` : name);

/** Suggestions under the fields: one row at most, whatever the number of people. The rest are found by typing. */
const CHIPS = 5;
const chip = "inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-dashed px-3.5 text-left text-base leading-tight focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/**
 * Who to invite, with nothing to learn: a name, then a phone or email if there is one. A list pasted anywhere goes
 * in whole, and what was understood shows as it is typed. Typing a name offers the people of other letters; they
 * are also a tap away below. `people`: the host's people, if they can be picked here, the ones to offer first first.
 */
export function GuestBox({ onAdd, people = [], guests = [], onManage }: { onAdd: (more: Guest[]) => void; people?: Person[]; guests?: Guest[]; onManage?: () => void }) {
  const ui = useUI();
  const t = INVITE_TEXT[useLang()];
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [bad, setBad] = useState(false);
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(-1);
  const [fit, setFit] = useState(CHIPS);
  const row = useRef<HTMLUListElement>(null);
  const contacts = useHydrated() && hasContacts();
  // the text lives in the fields themselves, not in state: dictation and suggestions arrive without a key, and the page
  // being drawn again at that moment, as it does while it loads, would put back what there was before
  const nameBox = useRef<HTMLInputElement>(null), contactBox = useRef<HTMLInputElement>(null);
  const put = (n: string, c: string) => {
    if (nameBox.current) nameBox.current.value = n;
    if (contactBox.current) contactBox.current.value = c;
    setName(n); setContact(c);
  };
  const id = useId(), hint = `${id}-hint`, list = `${id}-list`, said = `${id}-said`;

  const free = useMemo(() => { const has = letterIndex(guests); return people.filter((p) => !has(p)); }, [people, guests]);
  const typed = name.trim() && !/[,;@]/.test(name) && !/^[\d\s+().-]+$/.test(name) ? search(free, name).slice(0, 6) : [];
  const open = focus && typed.length > 0;
  // what would go in, shown while typing: only once there is more than a name to read
  const reading = name.trim() && (contact.trim() || /[,;]/.test(name)) ? parsePeople(textOf(name, contact), homeCountry()) : null;

  const clear = () => { put("", ""); setBad(false); setActive(-1); };
  const add = (text: string) => {
    if (!text.trim()) { nameBox.current?.focus(); return; }
    const r = parsePeople(text, homeCountry());
    if (r.guests.length) onAdd(r.guests);
    put(r.unread.join("; "), "");
    setBad(r.unread.length > 0);
    setActive(-1);
    nameBox.current?.focus();
  };
  const pick = (p: Person) => { onAdd([asGuest(p, nanoid(6))]); clear(); nameBox.current?.focus(); };
  const paste = (e: React.ClipboardEvent<HTMLInputElement>, into: "name" | "contact") => {
    const pasted = e.clipboardData.getData("text/plain");
    // a list goes straight in; one name or number lands in the field, to be finished
    if (!/[\n\t]/.test(pasted.trim())) return;
    e.preventDefault();
    const now = nameBox.current?.value ?? name;
    add(into === "name" ? (now.trim() ? `${now}\n${pasted}` : pasted) : textOf(now, pasted));
  };

  // as many as fit on one line: the ones that would start a second line are left out, not hidden
  const offer = free.slice(0, CHIPS), offerKey = offer.map((p) => `${p.id}:${p.name}`).join("|");
  const [was, setWas] = useState(offerKey);
  if (was !== offerKey) { setWas(offerKey); setFit(CHIPS); }
  const shown = offer.slice(0, fit);
  useLayoutEffect(() => {
    const ul = row.current;
    if (!ul) return;
    let width = -1;
    const measure = () => {
      const items = [...ul.children] as HTMLElement[], chips = items.filter((li) => li.dataset.chip !== undefined);
      const top = items[0]?.offsetTop ?? 0, fitting = chips.filter((li) => li.offsetTop <= top + 4).length;
      if (fitting < chips.length) setFit(fitting);
    };
    const ro = new ResizeObserver(() => {
      if (ul.clientWidth === width) return;
      const grew = width >= 0 && ul.clientWidth > width;
      width = ul.clientWidth;
      if (grew) setFit(CHIPS); else measure();
    });
    ro.observe(ul);
    return () => ro.disconnect();
  });
  useLayoutEffect(() => {
    const ul = row.current;
    if (!ul) return;
    const items = [...ul.children] as HTMLElement[], chips = items.filter((li) => li.dataset.chip !== undefined);
    const top = items[0]?.offsetTop ?? 0, fitting = chips.filter((li) => li.offsetTop <= top + 4).length;
    if (fitting < chips.length) setFit(fitting);
  }, [fit, offerKey]);
  return (
    <div className="space-y-2">
      <form className="flex flex-wrap items-end gap-x-3 gap-y-2" onSubmit={(e) => { e.preventDefault(); if (open && active >= 0) pick(typed[active]); else add(textOf(nameBox.current?.value ?? name, contactBox.current?.value ?? contact)); }}>
        <div className="relative min-w-0 flex-[999_1_11rem]">
          <input ref={nameBox} defaultValue="" role="combobox" aria-expanded={open} aria-controls={list} aria-autocomplete="list" aria-activedescendant={open && active >= 0 ? `${list}-${active}` : undefined}
            aria-label={t.namePh} aria-invalid={bad || undefined} aria-describedby={[bad ? hint : "", reading ? said : ""].join(" ").trim() || undefined} placeholder={t.namePh}
            autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={4000} className="field block min-h-11 text-lg leading-snug"
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
            onChange={(e) => { setName(e.target.value); setActive(-1); if (!e.target.value.trim()) setBad(false); }}
            onKeyDown={(e) => {
              if (!open) return;
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((active + 1) % typed.length); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active <= 0 ? typed.length - 1 : active - 1); }
              else if (e.key === "Escape") { e.preventDefault(); setFocus(false); }
            }}
            onPaste={(e) => paste(e, "name")} />
          {open && (
            <ul id={list} role="listbox" aria-label={t.yours} className="absolute left-0 top-full z-30 w-max min-w-full max-w-[min(24rem,85vw)] mt-1 max-h-72 overflow-auto rounded-lg border border-ink/15 bg-sheet p-1 shadow-lg">
              {typed.map((p, i) => (
                <li key={p.id} id={`${list}-${i}`} role="option" aria-selected={i === active} data-person={p.name}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)} onMouseEnter={() => setActive(i)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 ${i === active ? "bg-ink/[.06] outline-2 outline-violet" : "hover:bg-ink/5"}`}>
                  <span className="truncate text-lg">{p.name || p.phone || p.email}</span>
                  {p.name && (p.phone || p.email) && <span className="ml-auto truncate text-sm text-muted">{p.phone ?? p.email}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="block min-w-0 flex-[999_1_9rem]">
          <span className="sr-only">{t.contactPh}</span>
          <input ref={contactBox} defaultValue="" placeholder={t.contactPh} inputMode="email" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={120}
            className="field block min-h-11 text-lg leading-snug" onChange={(e) => setContact(e.target.value)} onPaste={(e) => paste(e, "contact")} />
        </label>
        <SketchButton type="submit" tone="primary" seed="add-guest" className="grow"><Plus size={18} aria-hidden /> {ui.invite.add}</SketchButton>
      </form>
      {reading && (reading.guests.length > 0 || reading.unread.length > 0) && (
        <div id={said} className="flex flex-wrap items-center gap-1.5 text-sm" data-understood>
          <span className="text-muted">{t.understood}:</span>
          {reading.guests.map((g) => (
            <span key={g.id} className="inline-flex max-w-full items-center gap-1 rounded-full bg-violet-soft/50 px-2.5 py-1 leading-tight">
              <Check size={14} aria-hidden className="shrink-0 text-violet" />
              <span className="truncate">{[g.name, g.phone ?? g.email].filter(Boolean).join(" · ")}</span>
            </span>
          ))}
          {reading.unread.map((u, i) => <span key={i} className="max-w-full truncate rounded-full border border-dashed border-wax/60 px-2.5 py-0.5 text-wax">{u} ?</span>)}
        </div>
      )}
      {bad && <p id={hint} role="alert" className="text-sm text-wax">{t.unread}</p>}
      {(free.length > 0 || (onManage && people.length > 0)) && (
        <ul ref={row} className="flex flex-wrap items-center gap-2" aria-label={t.yours}>
          {onManage && (
            <li><button type="button" onClick={onManage} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-base text-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
              <UsersRound size={17} aria-hidden /> {t.yours} <span className="tabular-nums">({people.length})</span>
            </button></li>
          )}
          {shown.map((p) => (
            <li key={p.id} className="max-w-full" data-chip>
              <button type="button" onClick={() => pick(p)} aria-label={`${ui.invite.add} ${p.name || p.phone || p.email}`}
                className={`${chip} border-violet/50 bg-violet-soft/25 hover:border-solid hover:bg-violet-soft/60`}>
                <Plus size={15} aria-hidden className="shrink-0 text-violet" /><span className="min-w-0 truncate">{p.name || p.phone || p.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {contacts && (
        <button type="button" onClick={() => void pickContacts().then((g) => g.length && onAdd(g))} className="inline-flex min-h-11 items-center gap-1.5 text-base text-violet underline-offset-4 hover:underline">
          <Contact size={16} aria-hidden /> {ui.invite.contacts}
        </button>
      )}
    </div>
  );
}
