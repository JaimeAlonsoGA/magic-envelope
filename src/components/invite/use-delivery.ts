"use client";

import { useRef, useState } from "react";
import { composeLinks } from "@/lib/actions";
import { changes } from "@/lib/changes";
import { getDraft } from "@/lib/drafts";
import { letterNote } from "@/lib/blocks";
import { channelOf } from "@/lib/guests";
import { useOrigin } from "@/lib/hooks";
import { EMAIL_TEXT } from "@/lib/email/text";
import type { Guest, SentHow } from "@/lib/model";
import { copy, copyLater, openOutbound, openOutboundLater, share } from "@/lib/native";
import type { usePublish } from "@/lib/publish";

/** A step the browser only allows right after a tap, and the link took too long: offered again, now instant. */
export type Ready = { where: string; kind: "share" | "copy" | "open"; via?: string; run: () => void };

/**
 * Getting the link to people: share it, copy it, or open a chat with it written. The link is created on the
 * way if there isn't one yet. `where` names the control that asked, so its answer shows up next to it.
 */
export function useDelivery(draftId: string, pub: ReturnType<typeof usePublish>, onDelivered: (how: SentHow, g?: Guest, remind?: boolean) => void) {
  const origin = useOrigin();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const url = (id: string, g?: Guest) => `${origin}/c/${id}${g ? `?g=${g.id}` : ""}`;
  const flash = (where: string) => {
    setCopied(where);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2500);
  };
  const isReady = () => { const d = getDraft(draftId); return !!d && !changes(d).unsynced; };

  /** Runs one delivery, with its waiting, its failure and (if the tap went stale) its second chance. */
  const attempt = async (where: string, work: (link: Promise<string>) => Promise<boolean | "cancelled">, again: Omit<Ready, "where" | "run"> & { run: (id: string) => Promise<boolean> }, how: SentHow, g?: Guest, remind?: boolean) => {
    if (busy) return;
    setReady(null);
    setFailed(null);
    setBusy(where);
    const link = isReady() ? Promise.resolve(getDraft(draftId)!.publishedId!) : pub.ensure();
    try {
      const done = await work(link);
      if (done === true) onDelivered(how, g, remind);
      const id = await link; // throws if that's what went wrong
      if (done === false) setReady({ where, kind: again.kind, via: again.via, run: () => void again.run(id).then((ok) => { if (ok) { setReady(null); onDelivered(how, g, remind); } }) });
    } catch {
      setFailed(where);
    } finally {
      setBusy(null);
    }
  };

  const copyText = (where: string, text: (id: string) => string, g?: Guest) => {
    const ok = (yes: boolean) => { if (yes) flash(where); return yes; };
    return attempt(where, async (link) => {
      const t = link.then(text);
      t.catch(() => {});
      return ok(await (isReady() ? copy(text(getDraft(draftId)!.publishedId!)) : copyLater(t)));
    }, { kind: "copy", run: (id) => copy(text(id)).then(ok) }, "link", g);
  };

  const note = (id: string, g?: Guest) => letterNote(getDraft(draftId)!.card, g?.name, url(id, g));

  const shareLink = (where: string, g?: Guest) => {
    const run = async (id: string) => {
      const n = note(id, g);
      const r = await share({ title: n.subject, text: n.chat, url: url(id, g) });
      if (r === "copied") flash(where);
      return r;
    };
    return attempt(where, async (link) => {
      const r = await run(await link);
      return r === "cancelled" ? "cancelled" : r === "shared" || r === "copied";
    }, { kind: "share", run: async (id) => { const r = await run(id); return r === "shared" || r === "copied"; } }, "share", g);
  };

  /** WhatsApp on a phone, with the invitation written and nobody chosen yet. For the code a computer shows. */
  const phoneLink = (id: string) => composeLinks("whatsapp", "", note(id).chat).app;

  /**
   * Opens the guest's chat or a new email with the invitation (or a reminder) written. Without a contact:
   * WhatsApp's own picker.
   */
  const message = (where: string, g?: Guest, remind = false) => {
    const to = g && channelOf(g);
    const links = (id: string) => {
      const n = note(id, g);
      const again = `${EMAIL_TEXT[getDraft(draftId)!.card.lang].chatRemind(g?.name.trim())}\n${url(id, g)}`;
      return composeLinks(to?.via ?? "whatsapp", to?.to ?? "", remind ? again : to?.via === "email" ? n.email : n.chat, n.subject);
    };
    return attempt(where, async (link) => {
      if (isReady()) { const l = links(getDraft(draftId)!.publishedId!); return openOutbound(l.web, l.app); }
      return (await openOutboundLater(link.then(links, () => null))) ?? "cancelled";
    }, { kind: "open", via: to?.via ?? "whatsapp", run: async (id) => { const l = links(id); return openOutbound(l.web, l.app); } }, to?.via === "email" ? "mail" : "chat", g, remind);
  };

  return { busy, failed, copied, ready, url, phoneLink, copyLink: (where: string, g?: Guest) => copyText(where, (id) => url(id, g), g), copyText, shareLink, message };
}
export type Delivery = ReturnType<typeof useDelivery>;
