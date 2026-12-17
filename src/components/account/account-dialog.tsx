"use client";

import { LogOut, Trash2, X } from "lucide-react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { deleteAll, leave, loose, removePasskey, useAccount } from "@/lib/account/client";
import type { SyncState } from "@/lib/account/sync";
import { useDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/locale";
import { onBack } from "@/lib/native";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { SketchButton } from "../sketch";
import { Enter, textLink } from "./enter";
import { PasskeyOffer } from "./passkey-offer";
import { PickLetters } from "./pick-letters";
import { PrivacyLink } from "./privacy-link";

/** How saving goes. Its code is only here for those who saved, so it's read once it has loaded. */
let sync: typeof import("@/lib/account/sync") | null = null;
function useSaveState(): { state: SyncState; refused: number } {
  const key = useSyncExternalStore((l) => {
    let off = () => {}, on = true;
    void import("@/lib/account/sync").then((m) => { sync = m; if (on) { off = m.onSync(l); l(); } });
    return () => { on = false; off(); };
  }, () => `${sync?.syncState() ?? "saved"}:${sync?.refusals().length ?? 0}`, () => "saved:0");
  const [state, refused] = key.split(":");
  return { state: state as SyncState, refused: Number(refused) };
}

export type Step = "account" | "also" | "leave" | "erase" | "again" | "erased" | "erasing";

/** Everything about the account, in one small window: getting in, and the few things to do once inside. */
export function AccountDialog({ start = "account", onClose }: { start?: Step; onClose: () => void }) {
  const a = ACCOUNT_TEXT[useLang()];
  const { me, back: now } = useAccount();
  const [back, setBack] = useState(now); // it opened on the way back from Google
  const [step, setStep] = useState<Step>(back?.again ? "again" : start);
  // getting in isn't over when the account is known: what is saved has to arrive first
  const known = !!me && !me.out;
  const [inside, setInside] = useState(known);
  if (inside && !known) setInside(false);
  const [then, setThen] = useState<Step>((back?.again as Step | undefined) ?? "account"); // where they were going when we asked who they are
  const box = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null);
  const close = useEffectEvent(onClose);
  // before it leaves the page: that's what gives focus back to whatever opened it
  useLayoutEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const off = onBack(() => (close(), true));
    return () => { off(); d.close(); };
  }, []);
  // each step is read out from its title
  const first = useRef(true);
  const shows = `${step}:${inside}`;
  useEffect(() => { if (first.current) { first.current = false; return; } title.current?.focus(); }, [shows]);
  const again = (next: Step) => { setThen(next); setStep("again"); };

  const [head, body] = ((): [string, ReactNode] => {
    if (step === "erased" || step === "erasing") return [a[step], <SketchButton key="x" onClick={onClose}>{a.close}</SketchButton>];
    if (!me || !inside) return [me?.out ? a.out : a.open, (
      <div key="in" className="space-y-3">
        {!me?.out && <p className="text-muted">{a.why}</p>}
        <Enter email={me?.email} place="dialog" back={back} onIn={() => { setBack(null); setInside(true); setStep(loose().length ? "also" : "account"); }} />
      </div>
    )];
    if (step === "also") return [a.also, <Also key="also" onDone={() => setStep("account")} />];
    if (step === "again") return [a.again, <div key="again"><Enter email={me.email} fixed place="dialog" again={then} back={back} onIn={() => { setBack(null); setStep(then); }} /><Back onClick={() => { setBack(null); setStep("account"); }} /></div>];
    if (step === "leave") return [a.signOutHow, <Leave key="leave" onBack={() => setStep("account")} onDone={onClose} />];
    if (step === "erase") return [a.eraseTitle, <Erase key="erase" onBack={() => setStep("account")} onAgain={() => again("erase")} onDone={(left) => setStep(left ? "erasing" : "erased")} />];
    return [a.account, <Inside key="account" onStep={setStep} onAgain={() => again("account")} />];
  })();

  return (
    <dialog ref={box} aria-labelledby="account-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-ink/15 bg-sheet p-0 font-hand text-ink shadow-2xl backdrop:bg-black/40">
      <div className="space-y-3 p-5">
        <div className="flex items-start gap-3">
          <h2 ref={title} id="account-title" tabIndex={-1} className="mr-auto min-w-0 py-2 text-2xl leading-tight outline-none">{head}</h2>
          <button type="button" aria-label={a.close} title={a.close} onClick={onClose} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink"><X size={20} aria-hidden /></button>
        </div>
        {body}
      </div>
    </dialog>
  );
}

const Back = ({ onClick }: { onClick: () => void }) => { const a = ACCOUNT_TEXT[useLang()]; return <button type="button" className={textLink} onClick={onClick}>{a.back}</button>; };

function Inside({ onStep, onAgain }: { onStep: (s: Step) => void; onAgain: () => void }) {
  const lang = useLang(), a = ACCOUNT_TEXT[lang];
  const { me, details } = useAccount();
  const { state, refused } = useSaveState();
  useDrafts();
  const here = loose().length;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-lg [overflow-wrap:anywhere]">{me?.email}</p>
        <p role="status" className={state === "failed" ? "text-wax" : "text-muted"}>{a.state[state]}</p>
      </div>
      {refused > 0 && <p className="text-muted">{a.other(refused)}</p>}
      {here > refused && <p className="flex flex-wrap items-center gap-x-3">{a.onlyHere(here)} <button type="button" className={`${textLink} text-violet`} onClick={() => onStep("also")}>{a.saveThese(here)}</button></p>}
      <div className="border-t border-dashed border-ink/15 pt-3">
        <ul>
          {details?.passkeys.map((p) => {
            const name = a.passkeyOf(new Date(p.at).toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" }));
            return <li key={p.id} className="flex min-h-11 items-center gap-3"><span className="mr-auto">{name}</span><button type="button" className={textLink} aria-label={`${a.remove}: ${name}`} onClick={() => void removePasskey(p.id)}>{a.remove}</button></li>;
          })}
        </ul>
        <PasskeyOffer small={!!details?.passkeys.length} onAgain={onAgain} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 border-t border-dashed border-ink/15 pt-2">
        <button type="button" className={textLink} onClick={() => onStep("leave")}><LogOut size={16} aria-hidden /> {a.signOut}</button>
        <button type="button" className={`${textLink} hover:text-wax`} onClick={() => onStep("erase")}><Trash2 size={16} aria-hidden /> {a.erase}</button>
        <PrivacyLink />
      </div>
    </div>
  );
}

/** Letters of this browser that aren't in the account. It may not be only theirs: they say which are. */
function Also({ onDone }: { onDone: () => void }) {
  const a = ACCOUNT_TEXT[useLang()];
  const { me } = useAccount();
  useDrafts();
  const list = loose();
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(() => (strangers(me?.email) ? [] : list.map((d) => d.id)));
  const save = async () => {
    if (busy || !picked.length) return;
    setBusy(true);
    await (await import("@/lib/account/sync")).join(picked);
    onDone();
  };
  return (
    <div className="space-y-3">
      <PickLetters label={a.onlyYours} list={list} picked={picked} onPick={setPicked} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <SketchButton tone="primary" seed="also" disabled={!picked.length} aria-disabled={busy} onClick={() => void save()}>{a.saveThese(picked.length)}</SketchButton>
        <button type="button" className={textLink} onClick={onDone}>{a.leaveHere}</button>
      </div>
    </div>
  );
}
/** Somebody else has been sending from this browser: nothing comes ticked. */
function strangers(email?: string) {
  try { const h = JSON.parse(localStorage.getItem("me:host") ?? "{}") as { email?: string }; return !!h.email && h.email !== email; } catch { return false; }
}

function Leave({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const a = ACCOUNT_TEXT[useLang()];
  const [busy, setBusy] = useState(false), [all, setAll] = useState(false), [error, setError] = useState<"unsaved" | "failed" | null>(null);
  const go = async (clear: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const r = await leave({ clear, all });
    setBusy(false);
    if (r === "ok") onDone(); else setError(r);
  };
  return (
    <div className="space-y-3">
      <p className="text-muted">{a.leaveNote}</p>
      <div className="grid gap-2">
        <SketchButton tone="primary" seed="leave-clear" aria-disabled={busy} onClick={() => void go(true)}><span className="leading-tight">{a.leaveClear}</span></SketchButton>
        <SketchButton seed="leave-keep" aria-disabled={busy} onClick={() => void go(false)}><span className="leading-tight">{a.leaveKeep}</span></SketchButton>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--violet)]" checked={all} onChange={(e) => setAll(e.target.checked)} /> {a.everywhere}</label>
      {error && <p role="alert" className="text-wax">{a[error]}</p>}
      <Back onClick={onBack} />
    </div>
  );
}

function Erase({ onBack, onAgain, onDone }: { onBack: () => void; onAgain: () => void; onDone: (left: boolean) => void }) {
  const a = ACCOUNT_TEXT[useLang()];
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const r = await deleteAll();
    setBusy(false);
    if (r === "ok" || r === "left") onDone(r === "left"); else if (r === "again") onAgain(); else setFailed(true);
  };
  return (
    <div className="space-y-3">
      <p>{a.eraseWhat}</p>
      <p>{a.eraseLinks}</p>
      {failed && <p role="alert" className="text-wax">{a.failed}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <SketchButton tone="wax" seed="erase" aria-disabled={busy} onClick={() => void go()}>{a.eraseYes}</SketchButton>
        <Back onClick={onBack} />
      </div>
    </div>
  );
}
