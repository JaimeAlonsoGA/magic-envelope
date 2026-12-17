"use client";

import { BellRing, Loader2, Mail, MessageCircle, SkipForward } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { channelOf, labelOf } from "@/lib/guests";
import { useLang } from "@/lib/locale";
import type { Guest, Run } from "@/lib/model";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { PrivacyLink } from "../account/privacy-link";
import { SketchButton } from "../sketch";
import { Outcome } from "./outcome";
import type { Delivery } from "./use-delivery";
import type { Email } from "./use-email";

const link = "inline-flex min-h-11 items-center gap-1.5 rounded-md text-base text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";

/** What's left to do, worked out from the list: never more than one thing at a time. */
export type Todo =
  | { what: "emails"; ids: string[] }
  | { what: "chats"; ids: string[] }
  | { what: "remind"; emails: string[]; chats: string[] }
  | null;

export function NextStep({ todo, run, guests, mail, delivery: d, onStart, onOpen, onSkip, onStop, onRemind, sign, onEmails }: {
  todo: Todo; onEmails: (ids: string[]) => void; run: Run | undefined; guests: Guest[]; mail: Email; delivery: Delivery;
  onStart: (ids: string[]) => void; onOpen: (g: Guest) => void; onSkip: () => void; onStop: () => void; onRemind: (emails: string[], chats: string[]) => void;
  /** The invitation's signature: a good guess for the host's name. */
  sign: string;
}) {
  const t = INVITE_TEXT[useLang()];
  const r = mail.report;
  const names = (ids: string[]) => ids.map((id) => guests.find((g) => g.id === id)).filter((g): g is Guest => !!g).map(labelOf).join(", ");
  const next = run && guests.find((g) => g.id === run.left[0]);
  const viaMail = (ids: string[]) => ids.every((id) => { const g = guests.find((x) => x.id === id); return !!g && channelOf(g)?.via === "email"; });

  let main: ReactNode = null;
  if (mail.step) main = <Sign mail={mail} sign={sign} />;
  else if (mail.progress) main = (
    <p className="flex min-h-11 items-center gap-2"><Loader2 size={18} className="animate-spin" aria-hidden /> {t.sending(Math.min(mail.progress.done + 1, mail.progress.of), mail.progress.of)}</p>
  );
  else if (run && next) main = (
    <div className="space-y-1">
      <SketchButton tone="wax" seed="run" className="w-full" aria-disabled={!!d.busy} onClick={() => onOpen(next)}>
        {channelOf(next)?.via === "email" ? <Mail size={18} aria-hidden /> : <MessageCircle size={18} aria-hidden />} <span className="min-w-0 break-words leading-tight">{t.writeTo(labelOf(next))}</span>
      </SketchButton>
      <div className="flex flex-wrap items-center gap-x-5">
        <span className="mr-auto text-base text-muted" role="status">{t.step(run.of - run.left.length + 1, run.of)}</span>
        <button type="button" className={link} onClick={onSkip}><SkipForward size={16} aria-hidden /> {t.skip}</button>
        <button type="button" className={link} onClick={onStop}>{t.stopRun}</button>
      </div>
      <Outcome d={d} where="run" />
    </div>
  );
  else if (todo?.what === "emails") main = (
    <div>
      <SketchButton tone="wax" seed="emails" className="w-full" onClick={() => onEmails(todo.ids)}><Mail size={18} aria-hidden /> {t.emails(todo.ids.length)}</SketchButton>
      {mail.left !== null && mail.left < todo.ids.length && <p className="pt-1 text-base text-muted">{t.fit(mail.left)}</p>}
    </div>
  );
  else if (todo?.what === "chats") main = (
    <div>
      <SketchButton tone="wax" seed="chats" className="w-full" aria-disabled={!!d.busy} onClick={() => onStart(todo.ids)}>
        {viaMail(todo.ids) ? <Mail size={18} aria-hidden /> : <MessageCircle size={18} aria-hidden />} {viaMail(todo.ids) ? t.yourMail(todo.ids.length) : t.chats(todo.ids.length)}
      </SketchButton>
      <Outcome d={d} where="run" />
    </div>
  );
  else if (todo?.what === "remind") main = (
    <SketchButton seed="remind" className="w-full" onClick={() => onRemind(todo.emails, todo.chats)}>
      <BellRing size={18} aria-hidden /> <span className="leading-tight">{t.remind(todo.emails.length + todo.chats.length)}</span>
    </SketchButton>
  );

  return (
    <div className="space-y-1 empty:hidden">
      {main}
      {todo?.what === "chats" && !mail.step && !mail.progress && viaMail(todo.ids) && <p className="text-base text-muted">{mail.on === false ? t.emailOff : t.emailFull}</p>}
      {!mail.step && !mail.progress && mail.host.pass && (todo?.what === "emails" || (todo?.what === "remind" && todo.emails.length > 0)) && (
        <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
          <span className="min-w-0 break-words">{t.from(mail.host.name, mail.host.email)}</span>
          <button type="button" className="min-h-11 text-violet underline-offset-4 hover:underline" onClick={mail.change}>{t.change}</button>
        </p>
      )}
      <div role="status" className="space-y-1 empty:hidden">
        {r && r.sent > 0 && <p>{t.sent(r.sent)}</p>}
        {r && r.later > 0 && !run && todo?.what !== "chats" && <p>{t.later(r.later)}</p>}
        {r?.blocked && <p className="text-wax">{t.blocked}</p>}
        {r && !r.blocked && r.failed.length > 0 && (
          <p className="flex flex-wrap items-center gap-x-3 text-wax">
            <span className="min-w-0 break-words">{t.failed(names(r.failed))}</span>
            <button type="button" className="min-h-11 text-violet underline-offset-4 hover:underline" onClick={() => mail.send(r.failed, r.kind)}>{t.retry}</button>
          </p>
        )}
      </div>
    </div>
  );
}

/** Who the emails are from, and a code to prove the address is theirs. Asked once per browser. */
function Sign({ mail, sign }: { mail: Email; sign: string }) {
  const t = INVITE_TEXT[useLang()];
  const [name, setName] = useState(mail.host.name || sign);
  const [email, setEmail] = useState(mail.host.email);
  const [code, setCode] = useState("");
  const uid = useId();
  const first = useRef<HTMLInputElement>(null), second = useRef<HTMLInputElement>(null);
  const { step, error, checking } = mail;
  // straight to what's missing
  useEffect(() => (first.current?.value ? second.current ?? first.current : first.current)?.focus(), [step]);
  const nameBad = error === "name";
  const said = error && <p id={`${uid}-error`} role="alert" className="text-base text-wax">{t.codeError[error]}</p>;
  const wait = checking && <Loader2 size={18} className="animate-spin" aria-hidden />;

  if (step === "code") return (
    <form className="space-y-3 rounded-lg bg-ink/[.035] p-3" onSubmit={(e) => { e.preventDefault(); if (/^\d{6}$/.test(code)) void mail.giveCode(code); else first.current?.focus(); }}>
      <label className="block"><span className="block break-words leading-snug">{t.codeFor(mail.host.email)}</span>
        <input ref={first} key="code" aria-label={t.code} className="field mt-1 text-2xl tracking-[.3em]" value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={12} aria-invalid={!!error || undefined} aria-describedby={error ? `${uid}-error` : undefined}
          onChange={(e) => { const c = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(c); if (c.length === 6 && c !== code) void mail.giveCode(c); }} />
      </label>
      {said}
      <div className="flex flex-wrap items-center gap-x-5">
        {wait}
        <button type="button" className={link} onClick={() => { setCode(""); void mail.askCode(mail.host.name, mail.host.email); }}>{t.another}</button>
        <button type="button" className={link} onClick={mail.change}>{t.otherEmail}</button>
      </div>
    </form>
  );
  return (
    <form className="space-y-3 rounded-lg bg-ink/[.035] p-3" noValidate onSubmit={(e) => { e.preventDefault(); void mail.askCode(name, email); }}>
      <h3 className="text-xl leading-tight">{t.sign}</h3>
      <div className="grid gap-3 @md:grid-cols-2">
        <label className="block"><span className="block text-sm text-muted">{t.yourName}</span>
          <input ref={first} className="field text-lg" value={name} maxLength={40} autoComplete="name" aria-invalid={nameBad || undefined} aria-describedby={nameBad ? `${uid}-error` : undefined} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block"><span className="block text-sm text-muted">{t.yourEmail}</span>
          <input ref={second} type="email" className="field text-lg" value={email} maxLength={254} autoComplete="email" autoCapitalize="off" aria-invalid={(!!error && !nameBad) || undefined} aria-describedby={error && !nameBad ? `${uid}-error` : `${uid}-why`} onChange={(e) => setEmail(e.target.value)} />
        </label>
      </div>
      <p id={`${uid}-why`} className="text-sm text-muted">{t.yourEmailWhy}</p>
      {said}
      <div className="flex flex-wrap items-center gap-x-4">
        <SketchButton type="submit" tone="primary" size="sm" className="min-h-11" seed="code" aria-disabled={checking}>{wait} {t.getCode}</SketchButton>
        <button type="button" className={link} onClick={mail.cancel}>{t.stopRun}</button>
        <PrivacyLink />
      </div>
    </form>
  );
}
