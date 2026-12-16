"use client";

import { ArrowLeft, Check, ChevronDown, Copy, Download, FileSpreadsheet, KeyRound, Loader2, MessageCircle, QrCode, RefreshCw, Share2, Undo2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { addBlock, asksRsvp, fileSlug, hasContent, listTitle, needsLink } from "@/lib/blocks";
import { changes, named } from "@/lib/changes";
import { getDraft, useDraft } from "@/lib/drafts";
import { envelopeOf } from "@/lib/envelope";
import { contactOf } from "@/lib/guests";
import { useHydrated, usePageMeta } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import { envelopeBlocks } from "@/lib/mail";
import type { Draft, Guest, RsvpAnswer } from "@/lib/model";
import { haptic, hasShareSheet, saveFile, shareFile } from "@/lib/native";
import { fallbackName, hasName, usesName } from "@/lib/personalize";
import { usePublish } from "@/lib/publish";
import { suggestions } from "@/lib/suggest";
import { EnvelopeBack } from "../craft";
import { NoDraft } from "../no-draft";
import { ThanksCard } from "../editor/thanks-card";
import { useLetterImages } from "../export-stage";
import { SketchButton, SketchLink } from "../sketch";
import { Behind, Suggestions } from "../suggestions";
import { ANSWER_ICON, ANSWER_TONE, AddGuests, GuestRow } from "./guest-list";
import { Outcome, useErrorText } from "./outcome";
import { useDelivery } from "./use-delivery";
import { useReplies } from "./use-replies";

const ANSWERS: RsvpAnswer[] = ["yes", "maybe", "no"];
const csvCell = (s: string) => `"${s.replaceAll('"', '""')}"`;
const quiet = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md text-left text-base text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

export function Invite({ id }: { id: string }) {
  const hydrated = useHydrated();
  const [draft, save] = useDraft(id);
  if (!hydrated) return <div className="min-h-dvh" aria-busy />;
  if (!draft) return <NoDraft />;
  return <Page draft={draft} save={save} />;
}

const Section = ({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) => (
  <section className="border-t border-dashed border-ink/15 pt-6">
    <h2 className="font-hand text-2xl leading-tight">{title}</h2>
    {hint && <p className="mt-1 text-base text-muted">{hint}</p>}
    <div className="mt-4 space-y-3">{children}</div>
  </section>
);

/**
 * The one place to invite: a link for everyone, one for each guest, who's coming, and the invitation as an
 * image. Nothing here is published by looking at it: the link appears when the host sends, shares or copies.
 */
function Page({ draft, save }: { draft: Draft; save: (p: Partial<Omit<Draft, "id">>, touch?: boolean) => void }) {
  const ui = useUI();
  const lang = useLang();
  const t = ui.invite;
  const { card } = draft;
  const id = draft.id;
  const pub = usePublish(id);
  const errorText = useErrorText();
  const [delivered, setDelivered] = useState(false);
  const [removed, setRemoved] = useState<{ guest: Guest; at: number } | null>(null);
  const [updated, setUpdated] = useState(false);
  const [updateFailed, setUpdateFailed] = useState(false);
  usePageMeta(lang, t.title);

  const guests = draft.guests ?? [];
  const people = named(guests);
  const state = changes(draft);
  const can = hasContent(card);
  const missing = suggestions(card, ui);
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
  const sheet = hasShareSheet();

  const update = () => {
    setUpdateFailed(false);
    pub.ensure().then(() => { setUpdated(true); haptic("success"); }, () => setUpdateFailed(true));
  };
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
  const askWhoComes = () => {
    const blocks = [...card.blocks];
    const sign = blocks.findIndex((b) => b.type === "signature");
    blocks.splice(sign < 0 ? blocks.length : sign, 0, addBlock("rsvp"));
    save({ card: { ...card, blocks } });
  };

  // who answered: guests by their link, the rest with the name they gave on the shared one
  const answers = new Map((replies.data?.answers ?? []).filter((a) => a.guestId).map((a) => [a.guestId!, a.answer]));
  const others = (replies.data?.answers ?? []).filter((a) => !a.guestId || !guests.some((g) => g.id === a.guestId));
  const total = (a: RsvpAnswer) => [...answers.entries()].filter(([gid, x]) => x === a && guests.some((g) => g.id === gid)).length + others.filter((x) => x.answer === a).length;
  const pending = people.filter((g) => !answers.has(g.id)).length;
  const anyReply = ANSWERS.some((a) => total(a) > 0);

  const writesName = usesName(card) || Object.values(envelopeBlocks(card)).some((b) => "text" in b && hasName(b.text));

  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))] pt-[max(.5rem,env(safe-area-inset-top))] font-hand sm:px-6">
      <header className="flex items-center">
        <SketchLink href={`/edit/${id}`} className="text-base"><ArrowLeft size={18} aria-hidden /> {ui.edit}</SketchLink>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="w-24 shrink-0 [filter:drop-shadow(0_6px_10px_rgb(0_0_0/.18))] sm:w-32" aria-hidden><EnvelopeBack env={{ ...envelopeOf(card), slots: {} }} /></div>
        <div className="min-w-0 flex-[1_1_9rem]">
          <h1 className="text-4xl font-bold leading-none">{t.title}</h1>
          <p className="mt-2 line-clamp-2 text-lg leading-tight text-muted">{listTitle(card)}</p>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {!can ? <p className="rounded-xl bg-highlight/70 px-4 py-3">{t.empty}</p>
          : state.behind ? <Behind rsvpNew={draft.rsvpNew} busy={pub.busy} error={updateFailed ? errorText(pub.error) : null} onUpdate={update} />
            : <p role="status" className="text-base text-muted">{!draft.publishedId ? t.private : updated ? ui.editor.updated : t.current}</p>}
        <Suggestions list={missing} hrefFor={(s) => `/edit/${id}?fix=${s.blockId}`} />
      </div>

      <div className="mt-7 space-y-8">
        <Section title={t.everyone} hint={writesName ? t.everyoneHint(fallbackName(card)) : t.everyonePlain}>
          <div className="flex flex-wrap gap-2.5">
            {sheet
              ? <SketchButton tone="wax" seed="share-all" disabled={!can} onClick={() => void d.shareLink("all")}><Share2 size={18} aria-hidden /> {t.share}</SketchButton>
              : null}
            <SketchButton tone={sheet ? "plain" : "wax"} seed="copy-all" disabled={!can} onClick={() => void d.copyLink("all-copy")}>
              {d.copied === "all-copy" ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {d.copied === "all-copy" ? ui.copied : ui.copy}
            </SketchButton>
            {!sheet && <SketchButton seed="wa-all" disabled={!can} onClick={() => void d.message("all-wa")}><MessageCircle size={18} aria-hidden /> WhatsApp</SketchButton>}
          </div>
          {["all", "all-copy", "all-wa"].map((w) => <Outcome key={w} d={d} where={w} error={pub.error} />)}
          {draft.publishedId && !state.unsynced && <p className="select-all break-all text-sm text-muted">{d.url(draft.publishedId).replace(/^https?:\/\//, "")}</p>}
          {writesName && (
            <details className="group text-base">
              <summary className="inline-flex min-h-11 cursor-pointer items-center text-violet underline-offset-4 hover:underline">{t.fallback} <ChevronDown size={17} aria-hidden className="ml-1 transition-transform group-open:rotate-180" /></summary>
              <input className="field text-lg" aria-label={t.fallback} value={card.nameFallback ?? ""} placeholder={fallbackName({ ...card, nameFallback: undefined })} maxLength={60}
                onChange={(e) => save({ card: { ...card, nameFallback: e.target.value || undefined } })} />
            </details>
          )}
        </Section>

        <Section title={t.byName} hint={t.byNameHint}>
          <AddGuests guests={guests} setGuests={setGuests} />
          {removed && (
            <p role="status" className="pop flex flex-wrap items-center gap-x-3 rounded-lg bg-ink/5 px-3 text-base">
              {t.removed(removed.guest.name || t.noName)}
              <button type="button" onClick={putBack} className="inline-flex min-h-11 items-center gap-1.5 text-violet underline-offset-4 hover:underline"><Undo2 size={16} aria-hidden /> {ui.undo}</button>
            </p>
          )}
          <GuestRows {...{ draft, guests, answers, d, pub, can }} patch={patch} markSent={markSent} remove={remove} />
          {guests.some((g) => contactOf(g).trim()) && <p className="text-sm text-muted">{t.onDevice}</p>}
        </Section>

        {(asks || event || anyReply) && (
          <Section title={t.replies}>
            {!asks && (
              <div className="space-y-3">
                <p className="text-muted">{t.noAsk}</p>
                <SketchButton size="sm" className="min-h-11" onClick={askWhoComes}>{t.ask}</SketchButton>
              </div>
            )}
            {asks && !anyReply && <p className="text-muted">{t.noReplies}</p>}
            {anyReply && (
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-lg">
                {ANSWERS.filter((a) => total(a) > 0).map((a) => <li key={a} className={`inline-flex items-center gap-1.5 ${ANSWER_TONE[a]}`}>{ANSWER_ICON[a]} {t.count[a](total(a))}</li>)}
                {pending > 0 && <li className="text-muted">{t.count.pending(pending)}</li>}
              </ul>
            )}
            {others.length > 0 && (
              <div>
                <h3 className="text-sm text-muted">{t.viaShared}</h3>
                <ul className="divide-y divide-ink/10">
                  {others.map((a, i) => (
                    <li key={i} className="flex items-center gap-3 py-2">
                      <span className={`min-w-0 flex-1 break-words text-lg ${a.name ? "" : "text-muted"}`}>{a.name ?? t.noName}</span>
                      <span className={`inline-flex shrink-0 items-center gap-1 text-sm ${ANSWER_TONE[a.answer]}`}>{ANSWER_ICON[a.answer]} {ui.rsvp[a.answer]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {draft.publishedId && (asks || anyReply) && (
              <div className="flex flex-wrap items-center gap-x-4">
                <button type="button" className={quiet} disabled={replies.state === "loading"} onClick={() => void replies.load()}>
                  <RefreshCw size={16} aria-hidden className={replies.state === "loading" ? "animate-spin" : ""} /> {t.refresh}
                </button>
                {replies.state === "failed" && <span role="alert" className="text-wax">{t.repliesFailed}</span>}
              </div>
            )}
          </Section>
        )}

        <Downloads draft={draft} people={people} pub={pub} can={can} url={d.url} onDone={() => setDelivered(true)} />

        <details className="group border-t border-dashed border-ink/15 pt-4">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-2xl">{t.more} <ChevronDown size={20} aria-hidden className="ml-2 transition-transform group-open:rotate-180" /></summary>
          <div className="flex flex-col items-start">
            {people.length > 1 && (
              <button type="button" className={quiet} disabled={!can || !!d.busy} onClick={() => void d.copyText("links", (pid) => people.map((g) => `${g.name.trim()}: ${d.url(pid, g)}`).join("\n"))}>
                {d.copied === "links" ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />} {d.copied === "links" ? ui.copied : t.copyAll}
              </button>
            )}
            <Outcome d={d} where="links" error={pub.error} />
            {people.length > 0 && (
              <button type="button" className={quiet} onClick={() => {
                // links only if they exist: downloading the list must not create them
                const live = draft.publishedId && !state.unsynced ? draft.publishedId : null;
                const rows = people.map((g) => [g.name, g.phone ?? "", g.email ?? "", answers.get(g.id) ? ui.rsvp[answers.get(g.id)!] : "", ...(live ? [d.url(live, g)] : [])].map(csvCell).join(","));
                void saveFile(`${fileSlug(listTitle(card))}-guests.csv`, new Blob(["﻿", [`name,phone,email,reply${live ? ",link" : ""}`, ...rows].join("\n")], { type: "text/csv" }));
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
    </main>
  );
}

function GuestRows({ draft, guests, answers, d, pub, can, patch, markSent, remove }: {
  draft: Draft; guests: Guest[]; answers: Map<string, RsvpAnswer>; d: ReturnType<typeof useDelivery>; pub: ReturnType<typeof usePublish>; can: boolean;
  patch: (g: Guest) => void; markSent: (id: string, on: boolean) => void; remove: (g: Guest) => void;
}) {
  const { stage, draw, failed, drawing } = useDraw(draft, pub, d.url);
  const ui = useUI();
  if (!guests.length || !can) return null;
  const twins = new Map<string, number>();
  for (const g of named(guests)) { const k = g.name.trim().toLowerCase(); twins.set(k, (twins.get(k) ?? 0) + 1); }
  return (
    <>
      {stage}
      <ul className="divide-y divide-ink/10">
        {guests.map((g) => (
          <GuestRow key={g.id} guest={g} sentAt={draft.sent?.[g.id]} answer={answers.get(g.id)} twin={(twins.get(g.name.trim().toLowerCase()) ?? 0) > 1}
            delivery={d} drawing={drawing?.key === g.id} onChange={patch} onSent={(on) => markSent(g.id, on)} onRemove={() => remove(g)} onDownload={() => void draw(g.id, [g])} />
        ))}
      </ul>
      {failed && <p role="alert" className="text-wax">{ui.invite.drawFailed}</p>}
    </>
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

function Downloads({ draft, people, pub, can, url, onDone }: {
  draft: Draft; people: Guest[]; pub: ReturnType<typeof usePublish>; can: boolean; url: (id: string, g?: Guest) => string; onDone: () => void;
}) {
  const ui = useUI();
  const t = ui.invite;
  const { stage, draw, failed, drawing } = useDraw(draft, pub, url);
  const qrLink = draft.publishedId ? url(draft.publishedId) : "";
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const go = (key: string, who: (Guest | undefined)[], zip = false) => void draw(key, who, zip).then((ok) => ok && alive.current && onDone());
  return (
    <Section title={t.images} hint={t.imagesHint}>
      {stage}
      {needsLink(draft.card) && <p className="text-base">{t.qrNote}</p>}
      <div className="flex flex-wrap gap-2.5">
        <SketchButton seed="one-image" disabled={!can || !!drawing} onClick={() => go("one", [undefined])}>
          {drawing?.key === "one" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Download size={18} aria-hidden />} {t.one}
        </SketchButton>
        {people.length > 0 && (
          <SketchButton seed="all-images" disabled={!can || !!drawing} onClick={() => go("all", people, people.length > 1)}>
            {drawing?.key === "all" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Download size={18} aria-hidden />} {t.all(people.length)}
          </SketchButton>
        )}
      </div>
      <p role="status" className="text-muted empty:hidden">{drawing && t.drawing(Math.min(drawing.done + 1, drawing.of), drawing.of)}</p>
      {failed && <p role="alert" className="text-wax">{t.drawFailed}</p>}
      {/* only once there is a link to point to */}
      {qrLink && (
        <button type="button" className={quiet} onClick={async () => {
          const png = await QRCode.toDataURL(qrLink, { margin: 1, width: 1024 });
          await saveFile("magic-envelope-qr.png", await (await fetch(png)).blob());
        }}><QrCode size={17} aria-hidden /> {t.qr}</button>
      )}
    </Section>
  );
}
