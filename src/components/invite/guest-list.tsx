"use client";

import { Check, ChevronDown, ClipboardList, Contact, Copy, Download, HelpCircle, Loader2, Mail, MessageCircle, Plus, Share2, Trash2, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { GUEST_MAX, channelOf, contactOf, hasContacts, parseGuest, parseList, pickContacts, setContact } from "@/lib/guests";
import { useHydrated } from "@/lib/hooks";
import { useUI } from "@/lib/locale";
import type { Guest, RsvpAnswer } from "@/lib/model";
import { hasShareSheet } from "@/lib/native";
import { SketchButton } from "../sketch";
import type { Delivery } from "./use-delivery";
import { Outcome } from "./outcome";

export const ANSWER_ICON: Record<RsvpAnswer, ReactNode> = { yes: <Check size={15} aria-hidden />, maybe: <HelpCircle size={15} aria-hidden />, no: <X size={15} aria-hidden /> };
export const ANSWER_TONE: Record<RsvpAnswer, string> = { yes: "text-[#2f7d46] dark:text-[#7fd398]", maybe: "text-muted", no: "text-wax" };

/** Add one by one, paste a list, or pick them from the phone. */
export function AddGuests({ guests, setGuests }: { guests: Guest[]; setGuests: (g: Guest[]) => void }) {
  const ui = useUI();
  const t = ui.invite;
  const [name, setName] = useState("");
  const [pasting, setPasting] = useState(false);
  const [list, setList] = useState("");
  const [skipped, setSkipped] = useState(0);
  const contacts = useHydrated() && hasContacts();
  const input = useRef<HTMLInputElement>(null);

  const add = (more: Guest[]) => more.length && setGuests([...guests, ...more].slice(0, GUEST_MAX));
  const addOne = () => {
    // "Leo, Martina, Hugo" typed in one go is three guests; with a phone or email in it, it's one
    const one = parseGuest(name);
    const many = one && !contactOf(one) && name.includes(",") ? name.split(",").map(parseGuest).filter((g): g is Guest => !!g) : one ? [one] : [];
    add(many);
    if (many.length) setName("");
    input.current?.focus();
  };
  return (
    <div className="space-y-2">
      <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); addOne(); }}>
        <div className="min-w-0 flex-[1_1_9rem]">
          <input ref={input} aria-label={t.nameLabel} className="field min-h-11 text-lg" value={name} placeholder={t.namePh} maxLength={200} autoComplete="off" enterKeyHint="done" onChange={(e) => setName(e.target.value)} />
        </div>
        <SketchButton type="submit" tone="primary" seed="add-guest"><Plus size={18} aria-hidden /> {t.add}</SketchButton>
      </form>
      <div className="flex flex-wrap gap-x-4">
        <button type="button" aria-expanded={pasting} onClick={() => setPasting(!pasting)} className="inline-flex min-h-11 items-center gap-1.5 text-base text-violet underline-offset-4 hover:underline">
          {pasting ? <ChevronDown size={16} aria-hidden className="rotate-180" /> : <ClipboardList size={16} aria-hidden />} {pasting ? ui.less : t.paste}
        </button>
        {contacts && (
          <button type="button" onClick={() => void pickContacts().then(add)} className="inline-flex min-h-11 items-center gap-1.5 text-base text-violet underline-offset-4 hover:underline">
            <Contact size={16} aria-hidden /> {t.contacts}
          </button>
        )}
      </div>
      {pasting && (
        <div className="space-y-2">
          <label className="block">
            <span className="block text-sm text-muted">{t.pasteLabel}</span>
            <textarea className="field min-h-28 resize-y text-base" value={list} placeholder={"Leo\nMartina, +34 600 000 000\nHugo, hugo@mail.com"} autoFocus onChange={(e) => setList(e.target.value)} />
          </label>
          <SketchButton size="sm" tone="primary" disabled={!list.trim()} onClick={() => {
            const r = parseList(list);
            add(r.guests);
            setSkipped(r.skipped);
            setList("");
            setPasting(false);
          }}>{t.pasteGo}</SketchButton>
        </div>
      )}
      {skipped > 0 && <p role="status" className="text-sm text-muted">{t.skipped(skipped)}</p>}
    </div>
  );
}

const iconBtn = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base text-muted hover:bg-ink/5 hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";

/** One guest: who, where things stand, the one way to reach them, and the rest a tap away. */
export function GuestRow({ guest: g, showing, onShow, sentAt, answer, twin, delivery: d, drawing, onChange, onSent, onRemove, onDownload }: {
  guest: Guest;
  /** The invitation on screen is addressed to this guest. */
  showing: boolean; onShow: () => void; sentAt?: number; answer?: RsvpAnswer; twin: boolean; delivery: Delivery; drawing: boolean;
  onChange: (g: Guest) => void; onSent: (on: boolean) => void; onRemove: () => void; onDownload: () => void;
}) {
  const ui = useUI();
  const t = ui.invite;
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const sheet = useHydrated() && hasShareSheet();
  const where = `g:${g.id}`, whereCopy = `c:${g.id}`;
  const name = g.name.trim();
  const channel = channelOf(g);
  const contact = contactOf(g);
  const bad = !!contact.trim() && !channel;
  // without a contact: the share sheet on a phone, the link on a computer
  const copies = !channel && !sheet;
  const busy = d.busy === where;
  const go = () => (channel ? d.message(where, g) : sheet ? d.shareLink(where, g) : d.copyLink(where, g));
  const via = channel ? (channel.via === "email" ? t.email : "WhatsApp") : "";

  return (
    <li className="py-2" data-guest={name}>
      <div className="flex flex-wrap items-center gap-x-2">
        <button type="button" aria-pressed={showing} title={t.showFor(name || t.noName)} aria-label={t.showFor(name || t.noName)} onClick={onShow}
          className={`min-h-11 min-w-0 flex-[1_1_4.5rem] truncate rounded-md px-2 text-left text-lg leading-tight hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet aria-pressed:bg-violet-soft/40 ${name ? "" : "text-muted"}`}>
          {name || t.noName}
        </button>
        {answer
          ? <span className={`inline-flex items-center gap-1 text-sm ${ANSWER_TONE[answer]}`}>{ANSWER_ICON[answer]} {ui.rsvp[answer]}</span>
          : sentAt && <span className="inline-flex items-center gap-1 text-sm text-violet"><Check size={15} aria-hidden /> {t.sent}</span>}
        <div className="ml-auto flex items-center gap-1">
        <SketchButton size="sm" tone={sentAt || answer ? "plain" : "wax"} seed={g.id} disabled={!name || busy} className="min-h-11" onClick={() => void go()}
          aria-label={channel ? `${t.via(via)} · ${name}` : `${copies ? ui.copy : t.send} · ${name}`}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : d.copied === where ? <Check size={16} aria-hidden /> : channel?.via === "email" ? <Mail size={16} aria-hidden /> : channel ? <MessageCircle size={16} aria-hidden /> : copies ? <Copy size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
          {d.copied === where ? ui.copied : copies ? ui.copyShort : t.send}
        </SketchButton>
        <button type="button" aria-expanded={open} aria-label={t.options(name || t.noName)} title={open ? ui.less : t.options(name || t.noName)} onClick={() => { setOpen(!open); if (!open) onShow(); }}
          className="grid h-11 w-9 shrink-0 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet ">
          <ChevronDown size={20} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        </div>
      </div>
      <Outcome d={d} where={where} />
      {/* said next to the guest, not hidden in their options: this is why "Send" can't use their number */}
      {bad && !open && <button type="button" onClick={() => setOpen(true)} className="min-h-9 text-left text-sm text-wax underline-offset-4 hover:underline">{t.contactBad}</button>}

      {open && (
        <div className="mt-2 space-y-3 rounded-lg bg-ink/[.035] p-3">
          <div className="grid gap-3 @md:grid-cols-2">
            <label className="block"><span className="block text-sm text-muted">{t.nameLabel}</span>
              <input className="field text-lg" value={g.name} maxLength={80} autoComplete="off" onChange={(e) => onChange({ ...g, name: e.target.value })} />
              {twin && <span className="mt-1 block text-sm text-muted">{ui.duplicateName}</span>}
            </label>
            <label className="block"><span className="block text-sm text-muted">{t.contactLabel}</span>
              <input className={`field text-lg ${bad && touched ? "!border-wax" : ""}`} value={contact} inputMode="email" autoComplete="off" autoCapitalize="off" maxLength={120}
                aria-invalid={(bad && touched) || undefined} onBlur={() => setTouched(true)} onChange={(e) => onChange(setContact(g, e.target.value))} />
              {bad && <span className="mt-1 block text-sm text-wax">{t.contactBad}</span>}
            </label>
          </div>
          <div className="flex flex-wrap gap-x-1">
            {!copies && (
              <button type="button" className={iconBtn} disabled={!name || !!d.busy} onClick={() => void d.copyLink(whereCopy, g)}>
                {d.copied === whereCopy ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />} {d.copied === whereCopy ? ui.copied : ui.copy}
              </button>
            )}
            <button type="button" className={iconBtn} disabled={!name || drawing} onClick={onDownload}>
              {drawing ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Download size={17} aria-hidden />} {t.download}
            </button>
            <label className={`${iconBtn} cursor-pointer`}>
              <input type="checkbox" className="h-5 w-5 accent-[var(--violet)]" checked={!!sentAt} onChange={(e) => onSent(e.target.checked)} /> {t.markSent}
            </label>
            <button type="button" className={`${iconBtn} hover:!text-wax`} onClick={onRemove}><Trash2 size={17} aria-hidden /> {t.remove}</button>
          </div>
          <Outcome d={d} where={whereCopy} />
        </div>
      )}
    </li>
  );
}
