"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { endReturn, loose, useAccount } from "@/lib/account/client";
import { useDrafts } from "@/lib/drafts";
import { useLang } from "@/lib/locale";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { ThanksCard } from "../editor/thanks-card";
import { Enter } from "./enter";
import { PasskeyOffer } from "./passkey-offer";
import { PickLetters } from "./pick-letters";

const KEY = "me:save-offer";
const dismissed = () => { try { return localStorage.getItem(KEY) === "no"; } catch { return false; } };

/**
 * Once an invitation is out, the one moment when saving it makes sense to somebody: one offer, and if they close
 * it, never again (the way in stays on the home). Without accounts, or once it's settled, the usual thank-you.
 */
export function AfterSending({ draftId, host }: { draftId: string; /** The address they send from, and whether this browser confirmed it. */ host: { email: string; pass: string } }) {
  const a = ACCOUNT_TEXT[useLang()];
  const account = useAccount();
  const drafts = useDrafts();
  const [stage, setStage] = useState<"ask" | "in" | "closed">("ask");
  const [no] = useState(dismissed);
  const list = [...loose()].sort((x, y) => Number(y.id === draftId) - Number(x.id === draftId));
  // the ones they took out; on the way back from Google, as they left them
  const back = account.back?.place === "after" ? account.back : null;
  const [left, setLeft] = useState<string[]>(() => (back ? list.map((d) => d.id).filter((id) => !back.join.includes(id)) : []));
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (back) box.current?.scrollIntoView({ block: "center" }); }, [back]);
  if (account.on === null || stage === "closed") return null;

  const card = "pop relative space-y-3 rounded-xl border border-dashed border-violet/50 bg-violet-soft/20 p-4 pr-12 font-hand";
  const close = (
    <button type="button" aria-label={stage === "in" ? a.close : a.notNow} title={stage === "in" ? a.close : a.notNow} className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink"
      onClick={() => { if (stage === "ask") try { localStorage.setItem(KEY, "no"); } catch {} setStage("closed"); endReturn(); }}><X size={18} aria-hidden /></button>
  );
  if (stage === "in") return (
    <aside ref={box} className={card}>
      {close}
      <p role="status" className="flex items-center gap-2 text-lg"><Check size={20} aria-hidden className="shrink-0 text-violet" /> {a.saved(drafts.filter((d) => d.saved?.as === account.me?.tag).length)}</p>
      <PasskeyOffer />
    </aside>
  );
  if (!account.on || account.me || no || !list.length) return <ThanksCard />;
  const picked = list.map((d) => d.id).filter((id) => !left.includes(id));
  return (
    <aside ref={box} className={card} aria-labelledby="save-offer">
      {close}
      <div>
        <h2 id="save-offer" className="text-xl leading-tight">{a.offer}</h2>
        <p className="text-muted">{a.why}</p>
      </div>
      <PickLetters label={a.will} list={list} picked={picked} onPick={(ids) => setLeft(list.map((d) => d.id).filter((id) => !ids.includes(id)))} />
      <Enter key={host.pass ? host.email : ""} email={host.email} known={!!host.pass} join={picked} place="after" back={back} onIn={() => setStage("in")} />
    </aside>
  );
}
