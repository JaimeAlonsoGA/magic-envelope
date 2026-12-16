"use client";

import { KeyRound, Loader2, Mail } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { askCode, enter, enterWithPasskey, hasPasskeys, type EnterError } from "@/lib/account/client";
import { address } from "@/lib/email/safe";
import { useHydrated } from "@/lib/hooks";
import { useLang } from "@/lib/locale";
import { haptic } from "@/lib/native";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { SketchButton } from "../sketch";
import { PrivacyLink } from "./privacy-link";

export const textLink = "inline-flex min-h-11 items-center gap-1.5 rounded-md text-left text-base text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";

/**
 * Getting in: an email, and the code that goes to it. The same for somebody new, somebody who comes back and
 * somebody who has to show it's them. `known`: they confirmed this address a moment ago, so saving to it is one
 * tap; if it turns out to have an account already, it asks for a code like any other.
 */
export function Enter({ email: first = "", known = false, fixed = false, join = [], onIn }: {
  email?: string; known?: boolean; /** Only this address will do. */ fixed?: boolean;
  /** Drafts they said are theirs: they go in with them. */ join?: string[];
  onIn: (email: string, fresh: boolean) => void;
}) {
  const lang = useLang(), a = ACCOUNT_TEXT[lang], t = INVITE_TEXT[lang];
  const [step, setStep] = useState<"known" | "email" | "code">(known ? "known" : "email");
  const [email, setEmail] = useState(first), [code, setCode] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState<EnterError | null>(null);
  const keys = useHydrated() && hasPasskeys();
  const box = useRef<HTMLInputElement>(null), moved = useRef(false);
  const uid = useId();
  useEffect(() => { if (moved.current) box.current?.focus(); }, [step]);
  const go = (s: typeof step) => { moved.current = true; setStep(s); };

  const attempt = async (work: () => Promise<EnterError | null | undefined>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const e = await work();
    setBusy(false);
    if (e) { setError(e); haptic("warn"); }
  };
  const send = () => attempt(async () => {
    const to = address(email);
    if (!to) { box.current?.focus(); return "bad"; }
    const e = await askCode(to, lang);
    if (!e) { setEmail(to); setCode(""); go("code"); }
    return e;
  });
  const give = (c: string) => attempt(async () => {
    const r = await enter(email, c, join);
    if ("error" in r) { box.current?.focus(); return r.error; }
    haptic("success");
    onIn(email, r.fresh);
  });
  const tap = () => attempt(async () => {
    const r = await enter(email, undefined, join);
    if (!("error" in r)) { haptic("success"); onIn(email, r.fresh); return; }
    if (r.error !== "code") return r.error;
    const e = await askCode(email, lang);
    if (!e || e === "soon") go("code");
    return e;
  });
  const key = () => attempt(async () => {
    const r = await enterWithPasskey(join);
    if (!r) return;
    if ("error" in r) return r.error;
    haptic("success");
    onIn("", r.fresh);
  });

  const said = error && (
    <div id={`${uid}-error`} role="alert" className="text-base text-wax">
      <p>{error === "passkey" ? a.passkeyFailed : error === "code" ? t.codeError.failed : t.codeError[error]}</p>
      {error === "unreachable" && <p className="text-muted">{a.optOut}</p>}
    </div>
  );
  const wait = busy && <Loader2 size={18} className="animate-spin" aria-hidden />;
  const passkey = keys && <button type="button" className={textLink} onClick={() => void key()}><KeyRound size={16} aria-hidden /> {a.passkey}</button>;

  if (step === "known") return (
    <div className="space-y-2">
      <SketchButton tone="primary" seed="save-to" className="w-full" aria-disabled={busy} onClick={() => void tap()}>{wait || <Mail size={18} aria-hidden />} <span className="min-w-0 leading-tight [overflow-wrap:anywhere]">{a.saveTo(email)}</span></SketchButton>
      {said}
      <div className="flex flex-wrap items-center gap-x-5"><button type="button" className={textLink} onClick={() => { setError(null); setEmail(""); go("email"); }}>{t.otherEmail}</button><PrivacyLink /></div>
    </div>
  );
  if (step === "code") return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (/^\d{6}$/.test(code)) void give(code); else box.current?.focus(); }}>
      <label className="block"><span className="block leading-snug [overflow-wrap:anywhere]">{t.codeFor(email)}</span>
        <input ref={box} aria-label={t.code} className="field mt-1 text-2xl tracking-[.3em]" value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={12} aria-invalid={!!error || undefined} aria-describedby={error ? `${uid}-error` : undefined}
          onChange={(e) => { const c = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(c); if (c.length === 6 && c !== code) void give(c); }} />
      </label>
      {said}
      <div className="flex flex-wrap items-center gap-x-5">
        {wait}
        <button type="button" className={textLink} onClick={() => void send()}>{t.another}</button>
        {!fixed && <button type="button" className={textLink} onClick={() => { setError(null); go("email"); }}>{t.otherEmail}</button>}
      </div>
    </form>
  );
  return (
    <form className="space-y-2" noValidate onSubmit={(e) => { e.preventDefault(); void send(); }}>
      {fixed ? <p className="[overflow-wrap:anywhere]">{email}</p> : (
        <label className="block"><span className="block text-sm text-muted">{a.email}</span>
          <input ref={box} type="email" className="field text-lg" value={email} maxLength={254} autoComplete="email" autoCapitalize="off" aria-invalid={!!error || undefined} aria-describedby={error ? `${uid}-error` : undefined} onChange={(e) => setEmail(e.target.value)} />
        </label>
      )}
      {said}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <SketchButton type="submit" tone="primary" size="sm" className="min-h-11" seed="account-code" aria-disabled={busy}>{wait} {t.getCode}</SketchButton>
        {passkey}
        {!fixed && <PrivacyLink />}
      </div>
    </form>
  );
}
