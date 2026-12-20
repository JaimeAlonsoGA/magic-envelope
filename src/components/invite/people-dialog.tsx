"use client";

import { Trash2, Undo2, X } from "lucide-react";
import { useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { setContact } from "@/lib/guests";
import { useLang, useUI } from "@/lib/locale";
import type { Guest } from "@/lib/model";
import { onBack } from "@/lib/native";
import { addPeople, editPerson, removePerson, restorePerson, usePeople } from "@/lib/people";
import { search, type Person } from "@/lib/people-book";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { GuestBox } from "./guest-box";

/**
 * Your people, to keep tidy: add someone, fix a name or a phone, take someone off. Letters keep their own guests:
 * this list is only where new letters pick from.
 */
/** `from`: what opened it, to go back to on closing (Safari doesn't focus a button when it's clicked). */
export function PeopleDialog({ onClose, from }: { onClose: () => void; from?: RefObject<HTMLElement | null> }) {
  const ui = useUI(), lang = useLang(), t = INVITE_TEXT[lang], a = ACCOUNT_TEXT[lang];
  const people = usePeople();
  const [q, setQ] = useState("");
  const [gone, setGone] = useState<Person | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const close = useEffectEvent(onClose);
  useLayoutEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const off = onBack(() => (close(), true));
    const back = from?.current;
    return () => { off(); d.close(); if (back?.isConnected) back.focus({ preventScroll: true }); };
  }, [from]);
  // in the order they had when it opened, newcomers on top: a name being fixed doesn't jump away
  const [order] = useState(() => new Map(people.map((p, i) => [p.id, i])));
  const shown = search(people, q).toSorted((x, y) => (order.get(x.id) ?? -1) - (order.get(y.id) ?? -1));

  return (
    <dialog ref={box} aria-labelledby="people-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-people
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-ink/15 bg-sheet p-0 font-hand text-ink shadow-2xl backdrop:bg-black/40">
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <h2 id="people-title" className="mr-auto min-w-0 py-2 text-2xl leading-tight">{t.yours} <span className="text-base text-muted">· {t.people(people.length)}</span></h2>
          <button type="button" aria-label={a.close} title={a.close} onClick={onClose} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"><X size={20} aria-hidden /></button>
        </div>
        <GuestBox onAdd={(more) => { addPeople(more); setGone(null); }} />
        {gone && (
          <p role="status" className="pop flex flex-wrap items-center gap-x-3 rounded-lg border border-dashed border-ink/20 px-3 text-base">
            {ui.invite.removed(gone.name || gone.phone || gone.email || ui.invite.noName)}
            <button type="button" onClick={() => { restorePerson(gone); setGone(null); }} className="inline-flex min-h-11 items-center gap-1.5 text-violet underline-offset-4 hover:underline"><Undo2 size={16} aria-hidden /> {ui.undo}</button>
          </p>
        )}
        {people.length > 8 && (
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className="field block min-h-11 text-lg" />
        )}
        {!people.length ? <p className="text-base text-muted">{t.yoursEmpty}</p> : (
          <ul className="divide-y divide-ink/10" aria-label={t.yours}>
            {shown.map((p) => <Row key={p.id} p={p} onRemove={() => setGone(removePerson(p.id) ?? null)} />)}
          </ul>
        )}
      </div>
    </dialog>
  );
}

/** One person, written where they are: changes keep as they are typed. */
function Row({ p, onRemove }: { p: Person; onRemove: () => void }) {
  const ui = useUI(), t = INVITE_TEXT[useLang()];
  const label = p.name || p.phone || p.email || ui.invite.noName;
  const contact = p.phone ?? p.email ?? "";
  return (
    <li className="flex items-center gap-2 py-1.5" data-person={label}>
      <div className="flex min-w-0 flex-1 flex-wrap gap-x-3">
      <label className="block min-w-0 flex-[999_1_9rem]"><span className="sr-only">{ui.invite.nameLabel}</span>
        <input className="field min-h-11 text-lg" value={p.name} maxLength={80} autoComplete="off" placeholder={ui.invite.nameLabel} onChange={(e) => editPerson({ ...p, name: e.target.value })} />
      </label>
      <label className="block min-w-0 flex-[999_1_9rem]"><span className="sr-only">{t.contactPh}</span>
        <input className="field min-h-11 text-lg" value={contact} maxLength={120} inputMode="email" autoComplete="off" autoCapitalize="off" placeholder={t.contactPh}
          onChange={(e) => { const g = setContact(p as unknown as Guest, e.target.value); editPerson({ ...p, phone: g.phone, email: g.email }); }} />
      </label>
      </div>
      <button type="button" aria-label={`${t.delete} · ${label}`} title={t.delete} onClick={onRemove}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-wax focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet"><Trash2 size={18} aria-hidden /></button>
    </li>
  );
}
