"use client";

import { Check, Copy, Download, FileSpreadsheet, Images, KeyRound, Loader2, MessageCircle, QrCode, RefreshCw, Share2, Smartphone, Undo2, UsersRound } from "lucide-react";
import { nanoid } from "nanoid";
import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { asksReply, asksRsvp, eventDate, fileSlug, hasContent, listTitle, needsLink } from "@/lib/blocks";
import { changes, linked } from "@/lib/changes";
import { getDraft, useDrafts } from "@/lib/drafts";
import { channelOf, contactOf, labelOf, mergePeople } from "@/lib/guests";
import { useLang, useUI } from "@/lib/locale";
import type { Draft, Guest, RsvpAnswer, Run, SentHow } from "@/lib/model";
import { hasShareSheet, prefersApp, saveFile, shareFile } from "@/lib/native";
import { gathers } from "@/lib/occasions";
import type { usePublish } from "@/lib/publish";
import type { Suggestion } from "@/lib/suggest";
import { useAccount } from "@/lib/account/client";
import { remember, usePeople } from "@/lib/people";
import { asGuest, ranked } from "@/lib/people-book";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { INVITE_TEXT } from "@/lib/ui-invite";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { AfterSending } from "../account/after-sending";
import { LockLinks, NeedsSignIn } from "../account/notes";
import { ClearShared, NewLink } from "./sure";
import { PrivacyLink } from "../account/privacy-link";
import { Expand } from "../expand";
import { useLetterImages } from "../export-stage";
import { Letters } from "../reply/letters";
import { SketchButton } from "../sketch";
import { Suggestions } from "../suggestions";
import { GuestBox } from "./guest-box";
import { PeopleDialog } from "./people-dialog";
import { ANSWER_ICON, ANSWER_TONE, GuestRow, Notes } from "./guest-list";
import { NextStep, type Todo } from "./next-step";
import { Outcome } from "./outcome";
import { useDelivery } from "./use-delivery";
import { useEmail } from "./use-email";
import { useReplies } from "./use-replies";

const ANSWERS: RsvpAnswer[] = ["yes", "maybe", "no"];
const DAY = 24 * 3600_000;
const csvCell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) && !/^\+[\d\s]+$/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; // never a formula
const quiet = "[&>svg]:shrink-0 inline-flex min-h-11 items-center gap-2 rounded-md text-left text-base text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/** The name they signed the invitation with, unless it's still the sample's closing words (a big list, so it comes after the page). */
function useSignature(draft: Draft) {
  const b = draft.card.blocks.find((x) => x.type === "signature"), text = b?.type === "signature" ? b.text.trim() : "";
  const [name, setName] = useState("");
  useEffect(() => {
    let on = true;
    void import("@/lib/presets").then((m) => on && setName(text.length <= 40 && !m.isSampleSign(text) ? text : ""), () => {});
    return () => { on = false; };
  }, [text]);
  return name;
}

/**
 * The one place to invite. Two ways: WhatsApp for whoever you pick there, or a list of people, each with their
 * own link. From the list, one thing to do at a time. Nothing is published by looking at it: the link appears
 * when the host sends, shares or copies.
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
  const lang = useLang(), t = ui.invite, v = INVITE_TEXT[lang];
  const { card, id } = draft;
  const { me, back } = useAccount();
  const inAccount = !!me && draft.saved?.as === me.tag;
  const a = ACCOUNT_TEXT[lang];
  const [delivered, setDelivered] = useState(false);
  const [managing, setManaging] = useState(false);
  const everyone = usePeople();
  /** The last change to the list, said and undoable. */
  const [notice, setNotice] = useState<{ text: string; undo: (now: Guest[]) => Guest[] } | null>(null);
  const guests = draft.guests ?? [];
  const people = linked(guests, draft.publishedGuests);
  const can = hasContent(card);
  const replies = useReplies(draft);
  const mail = useEmail(draft, pub);
  const asks = asksRsvp(card);
  const sign = useSignature(draft);
  const event = gathers(card.kind);

  const setGuests = (next: Guest[]) => save({ guests: next });
  const patch = (g: Guest) => setGuests((getDraft(id)?.guests ?? []).map((x) => (x.id === g.id ? g : x)));
  const markSent = (gid: string, on: boolean, as?: SentHow) => {
    const now = getDraft(id);
    const sent = { ...now?.sent }, how = { ...now?.how };
    delete how[gid];
    if (on) { sent[gid] = Date.now(); if (as) how[gid] = as; } else delete sent[gid];
    save({ sent, how }, false);
  };
  const dropFromRun = (gid: string) => {
    const run = getDraft(id)?.run;
    if (!run?.left.includes(gid)) return;
    const left = run.left.filter((x) => x !== gid);
    save({ run: left.length ? { ...run, left } : undefined }, false);
  };
  const d = useDelivery(id, pub, (how, g, remind) => {
    setDelivered(true);
    if (!g) return;
    if (remind) save({ reminded: { ...getDraft(id)?.reminded, [g.id]: Date.now() } }, false);
    else markSent(g.id, true, how);
    if (how === "chat" || how === "mail") dropFromRun(g.id);
  });
  const { stage, draw, failed, drawing } = useDraw(draft, pub, d.url);
  const sheet = hasShareSheet();
  const computer = !prefersApp();
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const download = (key: string, guestsToDraw: (Guest | undefined)[], zip = false) => void draw(key, guestsToDraw, zip).then((ok) => ok && alive.current && setDelivered(true));

  const add = (more: Guest[]) => {
    const before = getDraft(id)?.guests ?? [];
    const r = mergePeople(before, more);
    setGuests(r.guests);
    remember(more);
    const fresh = new Set(r.added.map((g) => g.id)), was = new Map(before.map((g) => [g.id, g]));
    if (r.added.length) onWho(r.added[r.added.length - 1].id);
    setNotice(more.length > 1 || r.merged ? {
      text: [r.added.length > 0 && v.added(r.added.length), r.merged > 0 && v.merged(r.merged)].filter(Boolean).join(" "),
      undo: (now) => now.filter((g) => !fresh.has(g.id)).map((g) => was.get(g.id) ?? g),
    } : null);
  };
  const remove = (g: Guest) => {
    const at = guests.indexOf(g);
    setNotice({ text: t.removed(labelOf(g) || t.noName), undo: (now) => { const next = [...now]; next.splice(at, 0, g); return next; } });
    setGuests(guests.filter((x) => x.id !== g.id));
  };

  // who answered: guests by their link, the rest with the name they gave on the shared one
  const answers = new Map((replies.data?.answers ?? []).filter((a) => a.guestId).map((a) => [a.guestId!, a.answer]));
  const notes = new Map((replies.data?.answers ?? []).map((a) => [a.guestId, a.notes]));
  const wrote = new Set(replies.letters.map((l) => l.guestId));
  const others = (replies.data?.answers ?? []).filter((a) => !a.guestId || !guests.some((g) => g.id === a.guestId));
  const total = (a: RsvpAnswer) => [...answers.entries()].filter(([gid, x]) => x === a && guests.some((g) => g.id === gid)).length + others.filter((x) => x.answer === a).length;
  const anyReply = ANSWERS.some((a) => total(a) > 0);

  /** Where things stand with each guest. An email counts for the address it went to, not for one typed since. */
  const standing = (g: Guest) => {
    const c = channelOf(g), how = draft.how?.[g.id], mailed = draft.mail?.[g.id];
    const about = c?.via === "email" && mailed?.to === c.to ? mailed : undefined;
    const sent = how === "email" ? about?.state === "sent" : !!draft.sent?.[g.id];
    const reminded = draft.reminded?.[g.id] ?? 0;
    return {
      via: c?.via, sent, unreachable: about?.state === "unreachable", last: Math.max(sent ? draft.sent?.[g.id] ?? 0 : 0, reminded),
      said: !sent ? null : how === "email" && reminded > (draft.sent?.[g.id] ?? 0) ? v.reminded : how ? v.state[how] : t.sent,
    };
  };
  const [now] = useState(() => Date.now());
  const todo = ((): Todo => {
    if (!can) return null;
    const all = people.map((g) => ({ id: g.id, answered: answers.has(g.id) || wrote.has(g.id), ...standing(g) }));
    const due = all.filter((x) => x.via && !x.sent && !x.answered && !x.unreachable);
    const emails = due.filter((x) => x.via === "email").map((x) => x.id), chats = due.filter((x) => x.via === "whatsapp").map((x) => x.id), ours = emails.filter(mail.sends);
    if (emails.length && mail.on === null) return null; // a moment, until we know who sends them
    if (ours.length) return { what: "emails", ids: ours };
    // without our emails, or with today's used up, theirs: nobody is left waiting
    if (chats.length || emails.length) return { what: "chats", ids: chats.length ? chats : emails };
    // reminding: only who was written to more than a day ago, hasn't answered, and still has something to come to
    const date = eventDate(card);
    if (!asks || !replies.data || (date && date.getTime() + DAY < now)) return null;
    const quietOnes = all.filter((x) => x.via && x.sent && !x.answered && !x.unreachable && now - x.last > DAY);
    const r = { emails: quietOnes.filter((x) => x.via === "email" && mail.sends(x.id)).map((x) => x.id), chats: quietOnes.filter((x) => x.via === "whatsapp" || !mail.sends(x.id)).map((x) => x.id) };
    return r.emails.length + r.chats.length ? { what: "remind", ...r } : null;
  })();
  // who is left in a run, without anyone gone, answered or out of reach since it began
  const left = (draft.run?.left ?? []).filter((gid) => { const g = guests.find((x) => x.id === gid); return g && channelOf(g) && !answers.has(gid) && !wrote.has(gid); });
  const run = draft.run && left.length ? { ...draft.run, left } : undefined;
  const start = (ids: string[], kind: Run["kind"], open: boolean) => {
    save({ run: { kind, left: ids, of: ids.length } }, false);
    setNotice(null);
    const first = guests.find((g) => g.id === ids[0]);
    if (open && first) { onWho(first.id); void d.message("run", first, kind === "remind"); }
  };

  const allDrafts = useDrafts();
  // the people on most letters are offered first
  const offered = useMemo(() => ranked(everyone, allDrafts.filter((x) => x.id !== id).map((x) => x.guests ?? [])), [everyone, allDrafts, id]);
  const past = allDrafts.filter((x) => x.id !== id && x.guests?.some((g) => labelOf(g)))
    .map((x) => ({ id: x.id, title: listTitle(x.card), guests: x.guests!.filter((g) => labelOf(g)) }));

  const twins = new Map<string, number>();
  for (const g of people) if (g.name.trim()) { const k = g.name.trim().toLowerCase(); twins.set(k, (twins.get(k) ?? 0) + 1); }
  const live = draft.publishedId && !changes(draft).unsynced ? draft.publishedId : null;
  const spin = (key: string, icon: ReactNode) => (drawing?.key === key ? <Loader2 size={18} className="animate-spin" aria-hidden /> : icon);

  return (
    <div className="space-y-6">
      {stage}
      <div className="space-y-2">
        {!can ? <p className="rounded-xl bg-highlight/70 px-4 py-3">{t.empty}</p>
          : status ?? (!draft.publishedId && <p className="text-base text-muted">{t.private}</p>)}
        <NeedsSignIn draft={draft} />
        <Suggestions list={missing} onPick={onFix} />

        {/* once there is a list, its next step leads */}
        <SketchButton tone={guests.length ? "plain" : "wax"} size={guests.length ? "md" : "lg"} className="w-full" seed="wa-all" disabled={!can} onClick={() => void d.message("all-wa")}><MessageCircle size={20} aria-hidden /> {v.wa}</SketchButton>
        <Outcome d={d} where="all-wa" error={pub.error} />
        <div className="flex flex-wrap gap-x-5">
          <button type="button" className={quiet} disabled={!can} onClick={() => void d.copyLink("all-copy")}>
            {d.copied === "all-copy" ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />} {d.copied === "all-copy" ? ui.copied : ui.copy}
          </button>
          {sheet && <button type="button" className={quiet} disabled={!can} onClick={() => void d.shareLink("all")}><Share2 size={17} aria-hidden /> {t.share}</button>}
          <button type="button" className={quiet} disabled={!can || !!drawing} aria-label={t.one} title={t.one} onClick={() => download("one", [undefined])}>{spin("one", <Download size={17} aria-hidden />)} {t.save}</button>
          {computer && !draft.publishedId && <button type="button" className={quiet} disabled={!can || pub.busy} onClick={() => void pub.ensure().catch(() => {})}><Smartphone size={17} aria-hidden /> {v.phone}</button>}
        </div>
        {["all", "all-copy"].map((w) => <Outcome key={w} d={d} where={w} error={pub.error} />)}
        {computer && draft.publishedId && can && <PhoneCode link={d.phoneLink(draft.publishedId)} hint={v.phoneHint} />}
        {needsLink(card) && !draft.publishedId && <p className="text-sm text-muted">{t.qrNote}</p>}
        <p role="status" className="text-muted empty:hidden">{drawing && t.drawing(Math.min(drawing.done + 1, drawing.of), drawing.of)}</p>
        {failed && <p role="alert" className="text-wax">{t.drawFailed}</p>}
      </div>

      <Letters list={replies.letters} closed={replies.closed} guests={guests} draftId={id} onAllow={(l) => void replies.allow(l)} />

      <section className="space-y-3 border-t border-dashed border-ink/15 pt-4" aria-labelledby="guests">
        <h2 id="guests" className="text-2xl leading-tight">{v.who}</h2>
        <GuestBox onAdd={add} people={offered} guests={guests} onManage={() => setManaging(true)} />
        {managing && <PeopleDialog guests={guests} onInvite={(picked) => add(picked.map((p) => asGuest(p, nanoid(6))))} onClose={() => setManaging(false)} />}
        {!guests.length && <SamePeople lists={past} onPick={add} />}
        {notice && (
          <p role="status" className="pop flex flex-wrap items-center gap-x-3 rounded-lg border border-dashed border-ink/20 px-3 text-base">
            {notice.text}
            <button type="button" onClick={() => { setGuests(notice.undo(getDraft(id)?.guests ?? [])); setNotice(null); }} className="inline-flex min-h-11 items-center gap-1.5 text-violet underline-offset-4 hover:underline"><Undo2 size={16} aria-hidden /> {ui.undo}</button>
          </p>
        )}
        <NextStep todo={todo} onEmails={(ids) => { setNotice(null); mail.send(ids, "invite"); }} run={run} guests={guests} mail={mail} delivery={d} sign={sign}
          onStart={(ids) => start(ids, "invite", true)}
          onOpen={(g) => { onWho(g.id); void d.message("run", g, run?.kind === "remind"); }}
          onSkip={() => { if (run) dropFromRun(run.left[0]); }}
          onStop={() => save({ run: undefined }, false)}
          onRemind={(emails, chats) => (emails.length ? mail.send(emails, "remind", () => { if (chats.length) start(chats, "remind", false); }) : start(chats, "remind", true))} />

        {(anyReply || ((asks || asksReply(card)) && draft.publishedId)) && (
          <div className="flex min-h-11 flex-wrap items-center gap-x-3">
            {anyReply ? (
              <ul aria-label={t.replies} className="mr-auto flex flex-wrap gap-x-3">
                {ANSWERS.filter((a) => total(a) > 0).map((a) => <li key={a} className={`inline-flex items-center gap-1 ${ANSWER_TONE[a]}`}>{ANSWER_ICON[a]} {t.count[a](total(a))}</li>)}
              </ul>
            ) : <span className="mr-auto text-base text-muted">{replies.data && !replies.letters.length && t.noReplies}</span>}
            <button type="button" aria-label={t.refresh} title={t.refresh} disabled={replies.state === "loading"} onClick={() => void replies.load()} className={`${quiet} w-11 justify-center`}>
              <RefreshCw size={17} aria-hidden className={replies.state === "loading" ? "animate-spin" : ""} />
            </button>
          </div>
        )}
        {replies.state === "old" && <p role="alert" className="text-wax">{a.deadLink} {a.askNew}</p>}
        {replies.data?.full && <p role="alert" className="text-wax">{v.full}</p>}
        {replies.state === "failed" && <p role="alert" className="text-wax">{t.repliesFailed}</p>}

        {guests.length > 0 && can && (
          <ul className="divide-y divide-ink/10" aria-label={t.guests}>
            {guests.map((g) => {
              const s = standing(g);
              return (
                <GuestRow key={g.id} guest={g} showing={who === g.id} onShow={() => onWho(g.id)} state={s.said} sent={s.sent} unreachable={s.unreachable} answer={answers.get(g.id)} notes={notes.get(g.id)} wrote={wrote.has(g.id)} opened={replies.opened.guests[g.id]} twin={(twins.get(g.name.trim().toLowerCase()) ?? 0) > 1}
                  byServer={mail.sends(g.id) !== false} emailing={mail.on === null || !!mail.progress} onEmail={() => mail.send([g.id], "invite")}
                  delivery={d} drawing={drawing?.key === g.id} onChange={patch} onSent={(on) => markSent(g.id, on)} onRemove={() => remove(g)} onDownload={() => void draw(g.id, [g])} />
              );
            })}
          </ul>
        )}
        {others.length > 0 && (
          <ul className="divide-y divide-ink/10 border-t border-ink/10" aria-label={t.viaShared}>
            {others.map((a, i) => (
              <li key={i} className="py-1"><div className="flex min-h-11 items-center gap-3">
                <span className={`min-w-0 flex-1 break-words text-lg ${a.name ? "" : "text-muted"}`}>{a.name ?? t.noName}</span>
                <span className={`inline-flex shrink-0 items-center gap-1 text-sm ${ANSWER_TONE[a.answer]}`}>{ANSWER_ICON[a.answer]} {ui.rsvp[a.answer]}</span>
              </div><Notes list={a.notes} /></li>
            ))}
          </ul>
        )}
        {replies.opened.shared > 0 && <p className="text-base text-muted">{REPLY_TEXT[lang].openedShared(replies.opened.shared)}</p>}
        {others.some((x) => !x.guestId) && <ClearShared draft={draft} n={others.filter((x) => !x.guestId).length} className={quiet} onDone={() => void replies.load()} />}
        {guests.some((g) => contactOf(g).trim()) && <p className="text-sm text-muted">{inAccount ? a.private : mail.on && guests.some((g) => g.email?.trim()) ? v.private : t.onDevice}{inAccount && mail.on && guests.some((g) => g.email?.trim()) && ` ${a.delivery}`} <PrivacyLink inline /></p>}
        {!asks && event && can && <SketchButton size="sm" className="min-h-11 w-full" seed="ask" onClick={onAsk}>{t.ask}</SketchButton>}
      </section>


      <Expand className="border-t border-dashed border-ink/15 pt-2" buttonClass="w-full" bodyClass="flex flex-col items-start">
          {guests.length > 0 && <SamePeople lists={past} onPick={add} />}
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
            <button type="button" className={quiet} disabled={!can || !!d.busy} onClick={() => void d.copyText("links", (pid) => people.map((g) => `${labelOf(g)}: ${d.url(pid, g)}`).join("\n"))}>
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
          {(draft.editKey || !draft.publishedId) && <button type="button" className={quiet} disabled={!can || !!d.busy} onClick={() => void d.copyText("key", (pid) => `${location.origin}/e/${pid}#${getDraft(id)?.editKey}`)}>
            {d.copied === "key" ? <Check size={17} aria-hidden /> : <KeyRound size={17} aria-hidden />} {d.copied === "key" ? ui.copied : ui.editElsewhere}
          </button>}
          <Outcome d={d} where="key" error={pub.error} />
          <NewLink draft={draft} className={quiet} />
          <LockLinks draft={draft} className={quiet} />
      </Expand>

      {(delivered || !!mail.report?.sent || (back?.place === "after" && back.path.startsWith(`/edit/${id}`))) && !run && !mail.progress && <AfterSending draftId={id} host={mail.host} />}
    </div>
  );
}

/** For a computer: the same message, opened on the phone. It holds the public link and nothing else. */
function PhoneCode({ link, hint }: { link: string; hint: string }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void QRCode.toDataURL(link, { margin: 2, width: 480, errorCorrectionLevel: "L" }).then((s) => on && setSrc(s));
    return () => { on = false; };
  }, [link]);
  return (
    <div className="flex items-center gap-3 py-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" width={120} height={120} data-phone-code={link} className="h-[7.5rem] w-[7.5rem] shrink-0 rounded-md bg-white" /> : <span className="h-[7.5rem] w-[7.5rem] shrink-0" />}
      <p className="text-base leading-snug text-muted">{hint}</p>
    </div>
  );
}

/** The people of earlier invitations on this device, by the invitation they came from. Nothing is added without a tap. */
function SamePeople({ lists, onPick }: { lists: { id: string; title: string; guests: Guest[] }[]; onPick: (g: Guest[]) => void }) {
  const v = INVITE_TEXT[useLang()];
  const [all, setAll] = useState(false);
  const ui = useUI();
  if (!lists.length) return null;
  return (
    <div className="space-y-1">
      <p className="text-sm text-muted">{v.same}</p>
      <ul className="flex flex-wrap gap-2">
        {(all ? lists : lists.slice(0, 3)).map((l) => (
          <li key={l.id} className="max-w-full">
            {/* new ids: each invitation has its own links */}
            <button type="button" onClick={() => onPick(l.guests.map(({ name, phone, email }) => ({ id: nanoid(6), name, phone, email })))}
              className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-dashed border-violet/60 bg-violet-soft/30 px-3.5 text-left text-base leading-tight hover:border-solid hover:bg-violet-soft/60 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet">
              <UsersRound size={16} className="shrink-0 text-violet" aria-hidden /> <span className="min-w-0 truncate">{l.title}</span> <span className="shrink-0 text-muted">{v.people(l.guests.length)}</span>
            </button>
          </li>
        ))}
        {lists.length > 3 && <li><button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="inline-flex min-h-11 items-center px-2 text-base text-muted underline-offset-4 hover:text-ink hover:underline">{all ? ui.less : ui.more}</button></li>}
      </ul>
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
