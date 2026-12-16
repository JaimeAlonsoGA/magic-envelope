"use client";

import { Check, ChevronDown, Copy, Download, FileSpreadsheet, Images, KeyRound, Loader2, MessageCircle, QrCode, RefreshCw, Share2, Undo2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { asksRsvp, fileSlug, hasContent, listTitle, needsLink } from "@/lib/blocks";
import { changes, named } from "@/lib/changes";
import { getDraft } from "@/lib/drafts";
import { contactOf } from "@/lib/guests";
import { useUI } from "@/lib/locale";
import { envelopeBlocks } from "@/lib/mail";
import type { Draft, Guest, RsvpAnswer } from "@/lib/model";
import { hasShareSheet, saveFile, shareFile } from "@/lib/native";
import { fallbackName, hasName, usesName } from "@/lib/personalize";
import type { usePublish } from "@/lib/publish";
import type { Suggestion } from "@/lib/suggest";
import { ThanksCard } from "../editor/thanks-card";
import { useLetterImages } from "../export-stage";
import { SketchButton } from "../sketch";
import { Suggestions } from "../suggestions";
import { ANSWER_ICON, ANSWER_TONE, AddGuests, GuestRow } from "./guest-list";
import { Outcome } from "./outcome";
import { useDelivery } from "./use-delivery";
import { useReplies } from "./use-replies";

const ANSWERS: RsvpAnswer[] = ["yes", "maybe", "no"];
const csvCell = (s: string) => `"${s.replaceAll('"', '""')}"`;
const quiet = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md text-left text-base text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/**
 * The one place to invite: a link for everyone, one for each guest, and who's coming, on the same list.
 * Nothing here is published by looking at it: the link appears when the host sends, shares or copies.
 */
export function InvitePanel({ draft, save, pub, status, who, onWho, onAsk, missing, onFix }: {
  draft: Draft; save: (p: Partial<Omit<Draft, "id">>, touch?: boolean) => void; pub: ReturnType<typeof usePublish>;
  /** Guests see an older version, or they've just been brought up to date. */
  status: ReactNode;
  /** The guest the invitation is being shown for. */
  who: string | null; onWho: (id: string) => void;
  onAsk: () => void; missing: Suggestion[]; onFix: (s: Suggestion) => void;
}) {
  const ui = useUI();
  const t = ui.invite;
  const { card, id } = draft;
  const [delivered, setDelivered] = useState(false);
  const [removed, setRemoved] = useState<{ guest: Guest; at: number } | null>(null);
  const guests = draft.guests ?? [];
  const people = named(guests);
  const state = changes(draft);
  const can = hasContent(card);
  const replies = useReplies(draft);
  const asks = asksRsvp(card);
  const event = card.kind !== "letter" && card.kind !== "launch";

  const setGuests = (next: Guest[]) => save({ guests: next });
  const patch = (g: Guest) => setGuests((getDraft(id)?.guests ?? []).map((x) => (x.id === g.id ? g : x)));
  const markSent = (gid: string, on: boolean) => {
    const sent = { ...getDraft(id)?.sent };
    if (on) sent[gid] = Date.now(); else delete sent[gid];
    save({ sent }, false);
  };
  const d = useDelivery(id, pub, (g) => { setDelivered(true); if (g) markSent(g.id, true); });
  const { stage, draw, failed, drawing } = useDraw(draft, pub, d.url);
  const sheet = hasShareSheet();
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const download = (key: string, guestsToDraw: (Guest | undefined)[], zip = false) => void draw(key, guestsToDraw, zip).then((ok) => ok && alive.current && setDelivered(true));

  const remove = (g: Guest) => {
    setRemoved({ guest: g, at: guests.indexOf(g) });
    setGuests(guests.filter((x) => x.id !== g.id));
  };
  const putBack = () => {
    if (!removed) return;
    const next = [...guests];
    next.splice(removed.at, 0, removed.guest);
    setGuests(next);
    setRemoved(null);
  };

  // who answered: guests by their link, the rest with the name they gave on the shared one
  const answers = new Map((replies.data?.answers ?? []).filter((a) => a.guestId).map((a) => [a.guestId!, a.answer]));
  const others = (replies.data?.answers ?? []).filter((a) => !a.guestId || !guests.some((g) => g.id === a.guestId));
  const total = (a: RsvpAnswer) => [...answers.entries()].filter(([gid, x]) => x === a && guests.some((g) => g.id === gid)).length + others.filter((x) => x.answer === a).length;
  const anyReply = ANSWERS.some((a) => total(a) > 0);

  const twins = new Map<string, number>();
  for (const g of people) { const k = g.name.trim().toLowerCase(); twins.set(k, (twins.get(k) ?? 0) + 1); }
  const writesName = usesName(card) || Object.values(envelopeBlocks(card)).some((b) => "text" in b && hasName(b.text));
  const live = draft.publishedId && !state.unsynced ? draft.publishedId : null;
  const spin = (key: string, icon: ReactNode) => (drawing?.key === key ? <Loader2 size={18} className="animate-spin" aria-hidden /> : icon);

  return (
    <div className="space-y-6">
      {stage}
      <div className="space-y-3">
        {!can ? <p className="rounded-xl bg-highlight/70 px-4 py-3">{t.empty}</p>
          : status ?? (!draft.publishedId && <p className="text-base text-muted">{t.private}</p>)}
        <Suggestions list={missing} onPick={onFix} />

        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2.5 [&>:first-child]:col-span-full">
          {sheet && <SketchButton tone="wax" seed="share-all" disabled={!can} onClick={() => void d.shareLink("all")}><Share2 size={18} aria-hidden /> {t.share}</SketchButton>}
          <SketchButton tone={sheet ? "plain" : "wax"} seed="copy-all" disabled={!can} onClick={() => void d.copyLink("all-copy")}>
            {d.copied === "all-copy" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {d.copied === "all-copy" ? ui.copied : ui.copy}
          </SketchButton>
          {!sheet && <SketchButton seed="wa-all" disabled={!can} onClick={() => void d.message("all-wa")}><MessageCircle size={18} aria-hidden /> WhatsApp</SketchButton>}
          <SketchButton seed="one-image" disabled={!can || !!drawing} aria-label={t.one} title={t.one} onClick={() => download("one", [undefined])}>
            {spin("one", <Download size={18} aria-hidden />)} {t.save}
          </SketchButton>
        </div>
        {["all", "all-copy", "all-wa"].map((w) => <Outcome key={w} d={d} where={w} error={pub.error} />)}
        {needsLink(card) && !draft.publishedId && <p className="text-sm text-muted">{t.qrNote}</p>}
        <p role="status" className="text-muted empty:hidden">{drawing && t.drawing(Math.min(drawing.done + 1, drawing.of), drawing.of)}</p>
        {failed && <p role="alert" className="text-wax">{t.drawFailed}</p>}
        {live && <p className="select-all break-all text-sm text-muted">{d.url(live).replace(/^https?:\/\//, "")}</p>}
      </div>

      <section className="space-y-3 border-t border-dashed border-ink/15 pt-4" aria-labelledby="guests">
        <div className="flex min-h-11 flex-wrap items-center gap-x-3">
          <h2 id="guests" className="mr-auto text-2xl leading-tight">{t.guests}</h2>
          {anyReply && (
            <ul aria-label={t.replies} className="flex flex-wrap gap-x-3">
              {ANSWERS.filter((a) => total(a) > 0).map((a) => <li key={a} className={`inline-flex items-center gap-1 ${ANSWER_TONE[a]}`}>{ANSWER_ICON[a]} {t.count[a](total(a))}</li>)}
            </ul>
          )}
          {asks && !anyReply && replies.data && <span className="text-base text-muted">{t.noReplies}</span>}
          {draft.publishedId && (asks || anyReply) && (
            <button type="button" aria-label={t.refresh} title={t.refresh} disabled={replies.state === "loading"} onClick={() => void replies.load()} className={`${quiet} w-11 justify-center`}>
              <RefreshCw size={17} aria-hidden className={replies.state === "loading" ? "animate-spin" : ""} />
            </button>
          )}
        </div>
        {replies.state === "failed" && <p role="alert" className="text-wax">{t.repliesFailed}</p>}

        <AddGuests guests={guests} setGuests={(next) => { setGuests(next); if (next.length > guests.length) onWho(next[next.length - 1].id); }} />
        {!guests.length && <p className="text-base text-muted">{t.byNameHint}</p>}
        {removed && (
          <p role="status" className="pop flex flex-wrap items-center gap-x-3 rounded-lg bg-ink/5 px-3 text-base">
            {t.removed(removed.guest.name || t.noName)}
            <button type="button" onClick={putBack} className="inline-flex min-h-11 items-center gap-1.5 text-violet underline-offset-4 hover:underline"><Undo2 size={16} aria-hidden /> {ui.undo}</button>
          </p>
        )}
        {guests.length > 0 && can && (
          <ul className="divide-y divide-ink/10" aria-labelledby="guests">
            {guests.map((g) => (
              <GuestRow key={g.id} guest={g} showing={who === g.id} onShow={() => onWho(g.id)} sentAt={draft.sent?.[g.id]} answer={answers.get(g.id)} twin={(twins.get(g.name.trim().toLowerCase()) ?? 0) > 1}
                delivery={d} drawing={drawing?.key === g.id} onChange={patch} onSent={(on) => markSent(g.id, on)} onRemove={() => remove(g)} onDownload={() => void draw(g.id, [g])} />
            ))}
          </ul>
        )}
        {others.length > 0 && (
          <ul className="divide-y divide-ink/10 border-t border-ink/10" aria-label={t.viaShared}>
            {others.map((a, i) => (
              <li key={i} className="flex min-h-11 items-center gap-3 py-1">
                <span className={`min-w-0 flex-1 break-words text-lg ${a.name ? "" : "text-muted"}`}>{a.name ?? t.noName}</span>
                <span className={`inline-flex shrink-0 items-center gap-1 text-sm ${ANSWER_TONE[a.answer]}`}>{ANSWER_ICON[a.answer]} {ui.rsvp[a.answer]}</span>
              </li>
            ))}
          </ul>
        )}
        {guests.some((g) => contactOf(g).trim()) && <p className="text-sm text-muted">{t.onDevice}</p>}
        {!asks && event && can && <SketchButton size="sm" className="min-h-11" seed="ask" onClick={onAsk}>{t.ask}</SketchButton>}
      </section>

      <details className="group border-t border-dashed border-ink/15 pt-2">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-lg marker:content-none [&::-webkit-details-marker]:hidden"><ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180" /> {t.more}</summary>
        <div className="flex flex-col items-start">
          {writesName && (
            <label className="mb-2 block w-full"><span className="block text-sm text-muted">{t.fallback}</span>
              <input className="field text-lg" value={card.nameFallback ?? ""} placeholder={fallbackName({ ...card, nameFallback: undefined })} maxLength={60}
                onChange={(e) => save({ card: { ...card, nameFallback: e.target.value || undefined } })} />
            </label>
          )}
          {people.length > 0 && (
            <button type="button" className={quiet} disabled={!can || !!drawing} onClick={() => download("all", people, people.length > 1)}>{spin("all", <Images size={17} aria-hidden />)} {t.all}</button>
          )}
          {/* only once there is a link to point to */}
          {draft.publishedId && (
            <button type="button" className={quiet} onClick={async () => {
              const png = await QRCode.toDataURL(d.url(draft.publishedId!), { margin: 1, width: 1024 });
              await saveFile("magic-envelope-qr.png", await (await fetch(png)).blob());
            }}><QrCode size={17} aria-hidden /> {t.qr}</button>
          )}
          {people.length > 1 && (
            <button type="button" className={quiet} disabled={!can || !!d.busy} onClick={() => void d.copyText("links", (pid) => people.map((g) => `${g.name.trim()}: ${d.url(pid, g)}`).join("\n"))}>
              {d.copied === "links" ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />} {d.copied === "links" ? ui.copied : t.copyAll}
            </button>
          )}
          <Outcome d={d} where="links" error={pub.error} />
          {people.length > 0 && (
            <button type="button" className={quiet} onClick={() => {
              // links only if they exist: downloading the list must not create them
              const rows = people.map((g) => [g.name, g.phone ?? "", g.email ?? "", answers.get(g.id) ? ui.rsvp[answers.get(g.id)!] : "", ...(live ? [d.url(live, g)] : [])].map(csvCell).join(","));
              void saveFile(`${fileSlug(listTitle(card))}-guests.csv`, new Blob(["\uFEFF", [`name,phone,email,reply${live ? ",link" : ""}`, ...rows].join("\n")], { type: "text/csv" }));
            }}><FileSpreadsheet size={17} aria-hidden /> {t.csv}</button>
          )}
          <button type="button" className={quiet} disabled={!can || !!d.busy} onClick={() => void d.copyText("key", (pid) => `${location.origin}/e/${pid}#${getDraft(id)?.editKey}`)}>
            {d.copied === "key" ? <Check size={17} aria-hidden /> : <KeyRound size={17} aria-hidden />} {d.copied === "key" ? ui.copied : ui.editElsewhere}
          </button>
          <Outcome d={d} where="key" error={pub.error} />
        </div>
      </details>

      {delivered && <ThanksCard />}
    </div>
  );
}

/**
 * Images are drawn right here, so downloading one publishes nothing. The exception is a QR code to this same
 * invitation: it needs the link to exist. If this browser can't draw it, a letter that's already out is drawn
 * by the server.
 */
function useDraw(draft: Draft, pub: ReturnType<typeof usePublish>, url: (id: string, g?: Guest) => string) {
  const img = useLetterImages();
  const [drawing, setDrawing] = useState<{ key: string; done: number; of: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const title = fileSlug(listTitle(draft.card));

  const one = async (g: Guest | undefined, link: string) => {
    try {
      return await img.render(draft.card, link, g?.name, "png");
    } catch (e) {
      if (!draft.publishedId || changes(getDraft(draft.id) ?? draft).unsynced) throw e;
      const r = await fetch(`/api/v1/letters/${draft.publishedId}/image${g ? `?g=${g.id}` : ""}`);
      if (!r.ok) throw e;
      return r.blob();
    }
  };
  const draw = async (key: string, who: (Guest | undefined)[], zip = false) => {
    if (drawing) return false;
    setFailed(false);
    setDrawing({ key, done: 0, of: who.length });
    try {
      const pid = needsLink(draft.card) ? await pub.ensure() : draft.publishedId;
      const link = (g?: Guest) => (pid ? url(pid, g) : location.origin);
      if (zip) {
        const file = await img.renderZip(draft.card, who.map((g) => ({ name: g?.name, shareUrl: link(g) })), "png", (done) => setDrawing({ key, done, of: who.length }));
        await saveFile(`${title}.zip`, file);
      } else {
        await shareFile(`${title}${who[0] ? `-${fileSlug(who[0].name)}` : ""}.png`, await one(who[0], link(who[0])), listTitle(draft.card));
      }
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setDrawing(null);
    }
  };
  return { stage: img.stage, draw, failed, drawing };
}
