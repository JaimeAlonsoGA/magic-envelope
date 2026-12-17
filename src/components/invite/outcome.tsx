"use client";

import { Copy, Loader2, MessageCircle, Share2 } from "lucide-react";
import { useLang, useUI } from "@/lib/locale";
import { MAX_PICTURES } from "@/lib/pictures";
import type { PublishError } from "@/lib/publish";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { SketchButton } from "../sketch";
import type { Delivery } from "./use-delivery";

export function useErrorText() {
  const ui = useUI(), a = ACCOUNT_TEXT[useLang()];
  return (e: PublishError | null) => (e === "signin" ? a.needed : e === "changed" ? a.changed : e === "old" ? `${a.deadLink} ${a.askNew}` : e === "offline" ? ui.landing.offline : e === "limit" ? ui.invite.limit : e === "pictures" ? ui.tooManyPictures(MAX_PICTURES) : e === "long" ? ui.letterTooLong : ui.invite.failed);
}

/** What came of a tap, right under it: creating the link, one more tap to finish, or what went wrong. */
export function Outcome({ d, where, error = null }: { d: Delivery; where: string; error?: PublishError | null }) {
  const ui = useUI();
  const text = useErrorText();
  const r = d.ready?.where === where ? d.ready : null;
  return (
    <div role="status" className="text-base empty:hidden">
      {d.busy === where && <p className="flex min-h-9 items-center gap-2 pt-1 text-sm text-muted"><Loader2 size={15} className="animate-spin" aria-hidden /> {ui.invite.creating}</p>}
      {d.failed === where && <p className="pt-2 text-wax">{text(error)}</p>}
      {r && (
        <p className="pop space-y-1 pt-2">
          <span className="block">{ui.invite.ready}</span>
          <SketchButton size="sm" tone="wax" className="min-h-11 w-full" onClick={r.run}>
            {r.kind === "copy" ? <Copy size={16} aria-hidden /> : r.kind === "open" ? <MessageCircle size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
            {r.kind === "copy" ? ui.copy : r.kind === "open" ? ui.invite.open(r.via === "email" ? ui.invite.email : "WhatsApp") : ui.invite.share}
          </SketchButton>
        </p>
      )}
    </div>
  );
}
