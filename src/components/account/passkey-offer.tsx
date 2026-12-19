"use client";

import { Fingerprint } from "lucide-react";
import { useState } from "react";
import { addPasskey, hasPasskeys, useAccount } from "@/lib/account/client";
import { useLang } from "@/lib/locale";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { SketchButton } from "../sketch";

/** Once inside, never on the way in: next time without a code. */
export function PasskeyOffer({ onAgain, small = false }: { onAgain?: () => void; small?: boolean }) {
  const a = ACCOUNT_TEXT[useLang()];
  const { details } = useAccount();
  const [result, setResult] = useState<"ok" | "failed" | null>(null);
  const add = () => void addPasskey().then((r) => { if (r === "again") onAgain?.(); else if (r !== "no") setResult(r); });
  const said = result && <p role="status" className={result === "failed" ? "text-wax" : "text-muted"}>{result === "ok" ? a.passkeyAdded : a.failed}</p>;
  if (!hasPasskeys() || !details || (details.passkeys.length > 0 && !small)) return said || null;
  return (
    <div className="space-y-1">
      {!small && <p>{a.noCode}. <span className="text-muted">{a.passkeyWhy}</span></p>}
      <SketchButton size="sm" className="min-h-11 w-full" seed="passkey" onClick={add}><Fingerprint size={18} aria-hidden /> {a.addPasskey}</SketchButton>
      {said}
    </div>
  );
}
