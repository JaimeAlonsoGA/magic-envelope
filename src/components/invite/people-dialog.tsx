"use client";

import { FileSpreadsheet, Trash2, Undo2, UserPlus, X } from "lucide-react";
import { useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { homeCountry, parsePeople, setContact } from "@/lib/guests";
import { fileToText, IMPORT_ACCEPT } from "@/lib/import-file";
import { useLang, useUI } from "@/lib/locale";
import type { Guest } from "@/lib/model";
import { onBack } from "@/lib/native";
import { addPeople, editPerson, removePerson, restorePerson, usePeople } from "@/lib/people";
import { letterIndex, search, type Person } from "@/lib/people-book";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { SketchButton } from "../sketch";
import { GuestBox } from "./guest-box";

/** Rows drawn at a time: hundreds of people stay quick to open, scroll and search. */
const PAGE = 40;
const quiet = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-base text-violet underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";

/**
 * Your people, to keep tidy: add someone, import a file, fix a name or a phone, take someone off. Letters keep their
 * own guests: this list is only where letters pick from. Opened from a letter (`guests`, `onInvite`), people can also
 * be chosen, alone or all at once, and invited to it.
 * `from`: what opened it, to go back to on closing (Safari doesn't focus a button when it's clicked).
 */
export function PeopleDialog({ onClose, from, guests, onInvite }: {
  onClose: () => void; from?: RefObject<HTMLElement | null>;
  guests?: Guest[]; onInvite?: (people: Person[]) => void;
}) {
  const ui = useUI(), lang = useLang(), t = INVITE_TEXT[lang], a = ACCOUNT_TEXT[lang];
  const people = usePeople();
  const [q, setQ] = useState("");
  const [count, setCount] = useState(PAGE);
  const [fresh, setFresh] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [notice, setNotice] = useState<{ text: string; undo?: Person } | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDialogElement>(null), file = useRef<HTMLInputElement>(null);
  const close = useEffectEvent(onClose);
  useLayoutEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const off = onBack(() => (close(), true));
    const back = from?.current;
    return () => { off(); d.close(); if (back?.isConnected) back.focus({ preventScroll: true }); };
  }, [from]);

  const letter = !!onInvite;
  const has = useMemo(() => letterIndex(guests ?? []), [guests]);
  // in the order they had when it opened, newcomers on top: a name being fixed doesn't jump away
  const [order] = useState(() => new Map(people.map((p, i) => [p.id, i])));
  const matching = useMemo(() => search(people, q).filter((p) => !fresh || !has(p)).toSorted((x, y) => (order.get(x.id) ?? -1) - (order.get(y.id) ?? -1)), [people, q, fresh, has, order]);
  const shown = matching.slice(0, count);
  const free = matching.filter((p) => !has(p));
  const chosen = people.filter((p) => picked.has(p.id) && !has(p));
  const all = free.length > 0 && free.every((p) => picked.has(p.id));

  const said = (r: { added: string[]; merged: number }) => [r.added.length > 0 && t.added(r.added.length), r.merged > 0 && t.merged(r.merged)].filter(Boolean).join(" ");
  const take = (more: Guest[]) => {
    const r = addPeople(more);
    if (letter && r.added.length) setPicked((s) => new Set([...s, ...r.added]));
    setNotice(more.length > 1 || r.merged ? { text: said(r) } : null);
  };
  const load = async (f: File) => {
    setFailed(false);
    try {
      const r = parsePeople(await fileToText(f), homeCountry());
      if (!r.guests.length) throw new Error("empty");
      take(r.guests);
    } catch { setFailed(true); }
  };
  const toggle = (id: string, on: boolean) => setPicked((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });

  return (
    <dialog ref={box} aria-labelledby="people-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-people
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-ink/15 bg-sheet p-0 font-hand text-ink shadow-2xl backdrop:bg-black/40">
      <div className="space-y-3 p-5 pb-0">
        <div className="flex items-start gap-3">
          <h2 id="people-title" className="mr-auto min-w-0 py-2 text-2xl leading-tight">{t.yours} <span className="text-base text-muted">· {t.people(people.length)}</span></h2>
          <button type="button" aria-label={a.close} title={a.close} onClick={onClose} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"><X size={20} aria-hidden /></button>
        </div>
        <GuestBox onAdd={take} />
        <div>
          <button type="button" className={quiet} onClick={() => file.current?.click()}><FileSpreadsheet size={17} aria-hidden /> {t.importFile}</button>
          <input ref={file} type="file" accept={IMPORT_ACCEPT} hidden data-import onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void load(f); }} />
        </div>
        {failed && <p role="alert" className="text-sm text-wax">{t.importFailed}</p>}
        {notice && (
          <p role="status" className="pop flex min-h-11 flex-wrap items-center gap-x-3 rounded-lg border border-dashed border-ink/20 px-3 text-base">
            {notice.text}
            {notice.undo && <button type="button" onClick={() => { restorePerson(notice.undo!); setNotice(null); }} className="inline-flex min-h-11 items-center gap-1.5 text-violet underline-offset-4 hover:underline"><Undo2 size={16} aria-hidden /> {ui.undo}</button>}
          </p>
        )}
        {(people.length > 8 || letter) && people.length > 0 && (
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            {people.length > 8 && <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setCount(PAGE); }} placeholder={t.search} aria-label={t.search} className="field block min-h-11 min-w-0 flex-[999_1_10rem] text-lg" />}
            {letter && (
              <button type="button" aria-pressed={fresh} onClick={() => { setFresh(!fresh); setCount(PAGE); }}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-dashed border-violet/50 px-3.5 text-base aria-pressed:border-solid aria-pressed:bg-violet-soft/50 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">{t.notInvited}</button>
            )}
          </div>
        )}
        {letter && free.length > 0 && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 text-base">
            <input type="checkbox" className="h-5 w-5 accent-[var(--violet)]" checked={all}
              onChange={(e) => setPicked((s) => { const n = new Set(s); for (const p of free) { if (e.target.checked) n.add(p.id); else n.delete(p.id); } return n; })} />
            {t.selectAll} <span className="text-muted tabular-nums">({free.length})</span>
          </label>
        )}
      </div>
      <div className="px-5 pb-5">
        {!people.length ? <p className="text-base text-muted">{t.yoursEmpty}</p> : (
          <ul className="divide-y divide-ink/10" aria-label={t.yours}>
            {shown.map((p) => (
              <Row key={p.id} p={p} on={has(p)} pick={letter ? picked.has(p.id) : undefined} onPick={(on) => toggle(p.id, on)}
                onRemove={() => { const gone = removePerson(p.id); setNotice(gone ? { text: ui.invite.removed(gone.name || gone.phone || gone.email || ui.invite.noName), undo: gone } : null); }} />
            ))}
          </ul>
        )}
        {matching.length > count && (
          <button type="button" className={`${quiet} mt-1 w-full justify-center`} onClick={() => setCount(count + PAGE)}>{t.showMore(matching.length - count)}</button>
        )}
      </div>
      {letter && people.length > 0 && (
        <div className="sticky bottom-0 border-t border-ink/10 bg-sheet px-5 py-3">
          <SketchButton tone="primary" seed="invite-picked" className="w-full" disabled={!chosen.length} onClick={() => { onInvite!(chosen); setPicked(new Set()); onClose(); }}>
            <UserPlus size={18} aria-hidden /> {t.inviteN(chosen.length)}
          </SketchButton>
        </div>
      )}
    </dialog>
  );
}

/** One person, written where they are: changes keep as they are typed. `pick`: chosen to invite, when there is a letter. */
function Row({ p, on, pick, onPick, onRemove }: { p: Person; on: boolean; pick?: boolean; onPick: (on: boolean) => void; onRemove: () => void }) {
  const ui = useUI(), t = INVITE_TEXT[useLang()];
  const label = p.name || p.phone || p.email || ui.invite.noName;
  const contact = p.phone ?? p.email ?? "";
  return (
    <li className="flex items-center gap-2 py-1.5" data-person={label}>
      {pick !== undefined && (
        <label className="grid h-11 w-8 shrink-0 cursor-pointer place-items-center" title={on ? t.onThis : undefined}>
          <input type="checkbox" className="h-5 w-5 accent-[var(--violet)]" checked={on || pick} disabled={on} aria-label={on ? `${label} · ${t.onThis}` : t.choose(label)} onChange={(e) => onPick(e.target.checked)} />
        </label>
      )}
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
