"use client";

import { KeyRound, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useAccount } from "@/lib/account/client";
import { getDraft } from "@/lib/drafts";
import { renewKey } from "@/lib/edit-key";
import { useLang } from "@/lib/locale";
import type { Draft } from "@/lib/model";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { textLink } from "../account/enter";
import { SketchButton } from "../sketch";

/** Something that can't be undone: what will happen first, and then a second tap. `go`: whether it worked, or why it can't. */
function Sure({ label, icon, text, yes, className, go }: { label: string; icon: ReactNode; text: ReactNode; yes: string; className: string; go: () => Promise<boolean | string> }) {
  const a = ACCOUNT_TEXT[useLang()];
  const [step, setStep] = useState<"ask" | "busy" | null>(null);
  const [wrong, setWrong] = useState("");
  if (!step) return <button type="button" className={className} onClick={() => { setWrong(""); setStep("ask"); }}>{icon} {label}</button>;
  const run = async () => {
    if (step === "busy") return;
    setStep("busy");
    setWrong("");
    const r = await go();
    setWrong(r === true ? "" : r || a.failed);
    setStep(r === true ? null : "ask");
  };
  return (
    <div className="space-y-2 rounded-lg bg-ink/[.035] p-3">
      <p className="leading-snug">{text}</p>
      {wrong && <p role="alert" className="text-wax">{wrong}</p>}
      <div className="flex flex-wrap items-center gap-x-5">
        <SketchButton size="sm" tone="wax" className="min-h-11" seed={label} aria-disabled={step === "busy"} onClick={() => void run()}>{yes}</SketchButton>
        <button type="button" className={textLink} onClick={() => setStep(null)}>{a.notNow}</button>
      </div>
    </div>
  );
}

/** The edit link got into the wrong hands: a new one, and the one from before stops working. */
export function NewLink({ draft, className }: { draft: Draft; className: string }) {
  const v = INVITE_TEXT[useLang()];
  const { me, on } = useAccount();
  const [ready, setReady] = useState(false);
  const saved = !!me && !me.out && draft.saved?.as === me.tag, mine = !!draft.editKey || saved;
  if (!draft.publishedId || draft.locked || !mine) return null;
  return (
    <>
      <Sure label={v.newLink} icon={<KeyRound size={17} aria-hidden />} text={<>{v.newLinkSure}{on && !saved && ` ${v.newLinkSave}`}</>} yes={v.newLinkYes} className={className}
        go={async () => { setReady(false); const r = await renewKey(draft.id); setReady(r === true); return r === "account" ? v.newLinkTaken : r; }} />
      <p role="status" className="text-base text-muted empty:hidden">{ready && v.newLinkReady}</p>
    </>
  );
}

/** Somebody filled the shared link with made-up names. */
export function ClearShared({ draft, n, className, onDone }: { draft: Draft; n: number; className: string; onDone: () => void }) {
  const v = INVITE_TEXT[useLang()];
  return (
    <Sure label={v.clear} icon={<Trash2 size={17} aria-hidden />} text={`${v.clearSure(n)} ${v.clearStay}`} yes={v.clearYes} className={className}
      go={async () => {
        const r = await fetch(`/api/card/${draft.publishedId}/rsvps`, { method: "DELETE", headers: { "x-edit-key": getDraft(draft.id)?.editKey ?? "" } }).catch(() => null);
        if (r?.ok) onDone();
        return !!r?.ok;
      }} />
  );
}
