"use client";

import { Check, ChevronDown, Copy, Download, HelpCircle, Loader2, Mail, MessageCircle, Share2, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { channelOf, contactOf, labelOf, setContact } from "@/lib/guests";
import { useHydrated } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Guest, RsvpAnswer } from "@/lib/model";
import { hasShareSheet } from "@/lib/native";
import { remember } from "@/lib/people";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { Outcome } from "./outcome";
import type { Delivery } from "./use-delivery";

export const ANSWER_ICON: Record<RsvpAnswer, ReactNode> = { yes: <Check size={15} aria-hidden />, maybe: <HelpCircle size={15} aria-hidden />, no: <X size={15} aria-hidden /> };
export const ANSWER_TONE: Record<RsvpAnswer, string> = { yes: "text-[#2f7d46] dark:text-[#7fd398]", maybe: "text-muted", no: "text-wax" };

const iconBtn = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base text-muted hover:bg-ink/5 hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";

/** What they wrote beside their answer: plain words, whatever is in them. More than one only if the link went round. */
export const Notes = ({ list }: { list?: string[] }) => list?.map((n, i) => <p key={i} data-note className="whitespace-pre-line break-words px-2 pb-1 text-base italic text-muted">{n}</p>);

/** One guest: who, where things stand, their own way to be reached, and the rest a tap away. */
export function GuestRow({ guest: g, showing, onShow, state, unreachable, sent, answer, notes, wrote, opened, twin, delivery: d, drawing, byServer, onEmail, emailing, onChange, onSent, onRemove, onDownload }: {
  guest: Guest;
  /** The invitation on screen is addressed to this guest. */
  showing: boolean; onShow: () => void;
  /** What was done for them, in words. */
  state: string | null; unreachable: boolean; sent: boolean; answer?: RsvpAnswer; /** Theirs, beside the answer. */ notes?: string[];
  /** They answered with a letter. */ wrote: boolean; /** When they opened it, if they did. */ opened?: string; twin: boolean; delivery: Delivery; drawing: boolean;
  /** Magic Envelope sends the email; otherwise it opens in the host's own. */
  byServer: boolean; onEmail: () => void; emailing: boolean;
  onChange: (g: Guest) => void; onSent: (on: boolean) => void; onRemove: () => void; onDownload: () => void;
}) {
  const ui = useUI();
  const lang = useLang(), t = ui.invite, v = INVITE_TEXT[lang], r = REPLY_TEXT[lang];
  const [open, setOpen] = useState<"all" | "name" | "contact" | null>(null);
  const [touched, setTouched] = useState(false);
  const nameBox = useRef<HTMLInputElement>(null), contactBox = useRef<HTMLInputElement>(null);
  // how they were when a field was entered: leaving it puts the change on your people too
  const was = useRef<Guest | null>(null);
  const enter = () => { was.current ??= g; };
  const leave = (e: React.FocusEvent) => {
    if (e.relatedTarget && (e.relatedTarget === nameBox.current || e.relatedTarget === contactBox.current)) return;
    if (was.current) remember([g], was.current);
    was.current = null;
  };
  useEffect(() => { if (open === "name") nameBox.current?.focus(); if (open === "contact") contactBox.current?.focus(); }, [open]);
  const sheet = useHydrated() && hasShareSheet();
  const where = `g:${g.id}`, whereCopy = `c:${g.id}`;
  const name = g.name.trim(), label = labelOf(g) || t.noName, contact = contactOf(g);
  const channel = channelOf(g);
  const bad = !!contact.trim() && !channel;
  const mails = channel?.via === "email";
  // an email goes out once: after that (or if it doesn't arrive) what's useful is their link
  const links = !channel || (mails && byServer && (sent || unreachable));
  const copies = links && !sheet;
  const busy = d.busy === where;
  const go = () => (links ? (sheet ? d.shareLink(where, g) : d.copyLink(where, g)) : mails && byServer ? onEmail() : d.message(where, g));
  const does = links ? (copies ? ui.copy : ui.invite.share) : t.via(mails ? t.email : "WhatsApp");

  return (
    <li className="py-1.5" data-guest={label}>
      <div className="flex flex-wrap items-center gap-x-2">
        <button type="button" aria-pressed={showing} title={t.showFor(label)} aria-label={t.showFor(label)} onClick={onShow}
          className="min-h-11 min-w-0 flex-[1_1_6rem] rounded-md px-2 text-left leading-tight hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet aria-pressed:bg-violet-soft/40">
          {/* sent: struck through like a name done on a paper list, still fully readable; the words beside it say so */}
          <span data-sent={sent || undefined} className={`block truncate text-lg leading-tight ${labelOf(g) ? "" : "text-muted"} ${sent ? "line-through decoration-ink/45 decoration-[1.5px]" : ""}`}>{label}</span>
          {name && contact.trim() && !bad && <span className="block truncate text-sm text-muted">{contact}</span>}
        </button>
        {answer
          ? <span className={`inline-flex items-center gap-1 text-sm ${ANSWER_TONE[answer]}`}>{ANSWER_ICON[answer]} {ui.rsvp[answer]}</span>
          : wrote ? <span className="text-sm text-violet">{r.wroteBack}</span>
          : opened ? <span className="text-sm text-violet" title={new Date(opened).toLocaleString(lang, { day: "numeric", month: "long", hour: "numeric" })}>{r.opened}</span>
          : unreachable ? <span className="text-sm text-wax">{v.unreachable}</span>
            : state && <span className="text-sm text-violet">{state}</span>}
        <div className="ml-auto flex items-center">
          <button type="button" disabled={busy || (mails && byServer && emailing) || !labelOf(g)} className={iconBtn} title={does} aria-label={d.copied === where ? ui.copied : `${does} · ${label}`} onClick={() => void go()}>
            {busy ? <Loader2 size={19} className="animate-spin" aria-hidden /> : d.copied === where ? <Check size={19} aria-hidden /> : !links ? (mails ? <Mail size={19} aria-hidden /> : <MessageCircle size={19} aria-hidden />) : copies ? <Copy size={19} aria-hidden /> : <Share2 size={19} aria-hidden />}
            {d.copied === where && <span>{ui.copied}</span>}
          </button>
          <button type="button" aria-expanded={!!open} aria-label={t.options(label)} title={open ? ui.less : t.options(label)} onClick={() => { setOpen(open ? null : "all"); if (!open) onShow(); }}
            className="grid h-11 w-9 shrink-0 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
            <ChevronDown size={20} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      <Notes list={notes} />
      <Outcome d={d} where={where} />
      {!open && bad && <button type="button" onClick={() => setOpen("contact")} className="min-h-9 px-2 text-left text-sm text-wax underline-offset-4 hover:underline">{t.contactBad}</button>}
      {!open && unreachable && !answer && !wrote && !opened && <p className="px-2 text-sm text-muted">{v.tryOther}</p>}
      {!open && !answer && !sent && !contact.trim() && <button type="button" onClick={() => setOpen("contact")} className="min-h-9 px-2 text-left text-sm text-violet underline-offset-4 hover:underline">{v.addContact}</button>}
      {!open && !name && !!contact.trim() && !bad && <button type="button" onClick={() => setOpen("name")} className="min-h-9 px-2 text-left text-sm text-violet underline-offset-4 hover:underline">{v.addName}</button>}

      {open && (
        <div className="mt-2 space-y-3 rounded-lg bg-ink/[.035] p-3">
          <div className="grid gap-3 @md:grid-cols-2">
            <label className="block"><span className="block text-sm text-muted">{t.nameLabel}</span>
              <input ref={nameBox} className="field text-lg" value={g.name} maxLength={80} autoComplete="off" onFocus={enter} onBlur={leave} onChange={(e) => onChange({ ...g, name: e.target.value })} />
              {twin && <span className="mt-1 block text-sm text-muted">{ui.duplicateName}</span>}
            </label>
            <label className="block"><span className="block text-sm text-muted">{t.contactLabel}</span>
              <input ref={contactBox} className={`field text-lg ${bad && touched ? "!border-wax" : ""}`} value={contact} inputMode="email" autoComplete="off" autoCapitalize="off" maxLength={120}
                aria-invalid={(bad && touched) || undefined} onFocus={enter} onBlur={(e) => { setTouched(true); leave(e); }} onChange={(e) => onChange(setContact(g, e.target.value))} />
              {bad && <span className="mt-1 block text-sm text-wax">{t.contactBad}</span>}
            </label>
          </div>
          <div className="flex flex-wrap gap-x-1">
            {!copies && (
              <button type="button" className={iconBtn} disabled={!labelOf(g) || !!d.busy} onClick={() => void d.copyLink(whereCopy, g)}>
                {d.copied === whereCopy ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />} {d.copied === whereCopy ? ui.copied : ui.copy}
              </button>
            )}
            <button type="button" className={iconBtn} disabled={drawing} onClick={onDownload}>
              {drawing ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Download size={17} aria-hidden />} {t.download}
            </button>
            <label className={`${iconBtn} cursor-pointer`}>
              <input type="checkbox" className="h-5 w-5 accent-[var(--violet)]" checked={sent} onChange={(e) => onSent(e.target.checked)} /> {t.markSent}
            </label>
            <button type="button" className={`${iconBtn} hover:!text-wax`} onClick={onRemove}><Trash2 size={17} aria-hidden /> {t.remove}</button>
          </div>
          <Outcome d={d} where={whereCopy} />
        </div>
      )}
    </li>
  );
}
