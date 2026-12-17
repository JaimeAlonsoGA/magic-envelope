"use client";

import Link from "next/link";
import { useState } from "react";
import { endReturn, useAccount } from "@/lib/account/client";
import { getDraft, patchDraft } from "@/lib/drafts";
import { useLang } from "@/lib/locale";
import type { Draft } from "@/lib/model";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { SketchButton } from "../sketch";
import { AccountDialog } from "./account-dialog";
import { textLink } from "./enter";

/** Two devices changed the same invitation: which of the two this one is, and the way to the other. */
export function TwinNote({ draft }: { draft: Draft }) {
  const a = ACCOUNT_TEXT[useLang()];
  const other = draft.twin && getDraft(draft.twin);
  if (!draft.twin) return null;
  return (
    <div role="status" className="rounded-xl bg-highlight/70 px-4 py-2">
      <p className="leading-snug">{draft.copy ? a.twinCopy : a.twinStays}</p>
      <div className="flex flex-wrap items-center gap-x-5">
        {other && <Link href={`/edit/${other.id}`} className={`${textLink} !text-ink underline`}>{a.see}</Link>}
        <button type="button" className={`${textLink} !text-ink`} onClick={() => patchDraft(draft.id, { twin: undefined }, false)}>{a.ok}</button>
      </div>
    </div>
  );
}

/** This letter came from an account and nobody is signed in: without its key, only they can reach its replies. */
export function NeedsSignIn({ draft }: { draft: Draft }) {
  const a = ACCOUNT_TEXT[useLang()];
  const { on, me, back } = useAccount();
  const [asked, setOpen] = useState(false);
  const open = asked || back?.place === "dialog";
  const needed = on && !!draft.saved && !!draft.publishedId && !draft.editKey && (!me || !!me.out || me.tag !== draft.saved.as);
  if (!needed && !open) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-highlight/70 px-4 py-2">
      <p className="mr-auto leading-snug">{a.needed}</p>
      <SketchButton size="sm" className="min-h-11" seed="needs" onClick={() => setOpen(true)}>{a.signin}</SketchButton>
      {open && <AccountDialog onClose={() => { setOpen(false); endReturn(); }} />}
    </div>
  );
}

/** Edit links are keys that anybody may have by now. Turning them off says first who loses them. */
export function LockLinks({ draft, className }: { draft: Draft; className: string }) {
  const a = ACCOUNT_TEXT[useLang()];
  const { me } = useAccount();
  const [step, setStep] = useState<"ask" | "busy" | "failed" | null>(null);
  if (draft.locked) return <p className="py-2 text-base text-muted">{a.locked}</p>;
  if (!me || me.out || draft.saved?.as !== me.tag || !draft.publishedId) return null;
  if (!step) return <button type="button" className={className} onClick={() => setStep("ask")}>{a.lock}</button>;
  const go = async () => {
    setStep("busy");
    const ok = await (await import("@/lib/account/sync")).lock(draft.id);
    setStep(ok ? null : "failed");
  };
  return (
    <div className="space-y-2 rounded-lg bg-ink/[.035] p-3">
      <p className="leading-snug">{a.lockSure}</p>
      {step === "failed" && <p role="alert" className="text-wax">{a.failed}</p>}
      <div className="flex flex-wrap items-center gap-x-5">
        <SketchButton size="sm" tone="wax" className="min-h-11" seed="lock" aria-disabled={step === "busy"} onClick={() => { if (step !== "busy") void go(); }}>{a.lockYes}</SketchButton>
        <button type="button" className={textLink} onClick={() => setStep(null)}>{a.notNow}</button>
      </div>
    </div>
  );
}
