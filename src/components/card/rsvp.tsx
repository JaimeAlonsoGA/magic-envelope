"use client";

import { Check, HelpCircle, Loader2, MessageCircle, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { composeLinks } from "@/lib/actions";
import { rsvpContact } from "@/lib/blocks";
import { useHydrated } from "@/lib/hooks";
import type { Dict } from "@/lib/i18n";
import { NOTE_MAX, NoteText, RSVP_NAME_MAX, RsvpName, type BlockOf, type Card, type RsvpAnswer } from "@/lib/model";
import { copy, haptic, openOutbound, prefersApp } from "@/lib/native";
import { linksHere } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";

/** The letter, and whose personal link this is. `messagesHost`: a letter from before answers were kept for the host, who waits for them as messages. `replies`: letters and notes are taken through it. */
export type RsvpKey = { id: string; g?: string; messagesHost?: boolean; replies?: boolean };
type Saved = { answer?: RsvpAnswer; name?: string; note?: string; device: string };
const storeKey = (k: RsvpKey) => `me:rsvp:${k.id}${k.g ? `:${k.g}` : ""}`;

/** What this browser answered before. Only ever read from here: the server tells no one what a guest said. */
function recall(key: string): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? "null") as Saved | null;
    if (s?.device) return s;
  } catch {}
  return { device: Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => (n % 36).toString(36)).join("") };
}
function keep(key: string, s: Saved) {
  try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* private mode: it just won't be remembered */ }
}

/**
 * Answering on the letter. A personal link already says who it is; the shared one asks for a name. The guest
 * sees whether the answer arrived, and can change it. Writing to the host is an extra, if they left a contact;
 * on a letter with `messagesHost` the answer opens that message by itself, whether or not it can be saved.
 * Without `rsvpKey` (view as guest) it works the same and saves nothing.
 */
export function RsvpForm({ b, g, card, title, guestName, rsvpKey, action, inputClass }: {
  b: BlockOf<"rsvp">; g: Dict["guest"]; card: Card; title: string; guestName?: string; rsvpKey?: RsvpKey;
  /** The style's button. */
  action: { className: string; style: CSSProperties }; inputClass: string;
}) {
  const t = g.rsvp, r = REPLY_TEXT[card.lang];
  const hydrated = useHydrated();
  const key = rsvpKey && storeKey(rsvpKey);
  const before = useMemo(() => (hydrated && key ? recall(key) : null), [hydrated, key]);
  const [now, setNow] = useState<{ state: "idle" | "saving" | "saved" | "failed" | "full"; answer?: RsvpAnswer } | null>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [needName, setNeedName] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const status = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const [noting, setNoting] = useState(false);
  const [noted, setNoted] = useState<string | null>(null);

  const asksName = !guestName && !rsvpKey?.g; // a personal link says who it is, even when the host had no name for them
  const name = typed ?? before?.name ?? "";
  const { state, answer } = now ?? { state: before?.answer ? ("saved" as const) : ("idle" as const), answer: before?.answer };
  const contact = rsvpContact(b);

  const note = noted ?? before?.note ?? "";
  // a message a person would write: thanks to the host (the signature), the answer, and who it's from
  const message = (a: RsvpAnswer) => {
    const host = card.blocks.find((x) => x.type === "signature")?.text.trim() || undefined;
    const from = guestName ?? name.trim();
    return `${g.reply.thanks(host)} ${g.reply[a]}${from ? `\n— ${from}` : ""}`;
  };
  const writeToHost = (a: RsvpAnswer) => {
    if (!contact) return;
    const l = composeLinks(b.channel, contact, message(a), title);
    if (!l.web && !prefersApp()) void copy(message(a)); // a computer may have nothing that sends an SMS
    openOutbound(l.web, l.app);
  };

  /** `words`: a note to go with it. Without it, the note there was stays. */
  const send = async (a: RsvpAnswer, { words, again = false }: { words?: string; again?: boolean } = {}) => {
    if (state === "saving") return;
    haptic();
    const who = asksName ? RsvpName.safeParse(name) : null;
    if (who && !who.success) {
      setNeedName(true);
      input.current?.focus();
      return;
    }
    setNow({ state: "saving", answer: a });
    // It leaves before the message opens, and arrives even if the guest goes to another app
    const saving = rsvpKey && before && (async () => fetch("/api/rsvp", {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(20_000), keepalive: true,
      body: JSON.stringify({ id: rsvpKey.id, g: rsvpKey.g, answer: a, device: before.device, ...(who?.success ? { name: who.data } : {}), ...(words !== undefined ? { note: words, ...linksHere(rsvpKey) } : {}) }),
    }))();
    if (rsvpKey?.messagesHost && !again) writeToHost(a); // inside the tap: later, the browser would block it
    if (saving) {
      try {
        const r = await saving;
        if (r.status === 409 && ((await r.json().catch(() => null)) as { error?: string } | null)?.error === "full") {
          setNow({ state: "full", answer: a });
          haptic("warn");
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        keep(storeKey(rsvpKey), { device: before.device, answer: a, ...(who?.success ? { name: who.data } : {}), note: words ?? note });
      } catch {
        setNow({ state: "failed", answer: a });
        haptic("warn");
        return;
      }
    }
    if (words !== undefined) { setNoted(words); setNoting(false); }
    setNow({ state: "saved", answer: a });
    haptic("success");
    // the buttons it was given with are gone: the keyboard continues from the result
    requestAnimationFrame(() => status.current?.focus({ preventScroll: true }));
  };

  const opts: [RsvpAnswer, string, ReactNode][] = [
    ["yes", g.attending, <Check key="y" size={16} aria-hidden />], ["maybe", g.maybe, <HelpCircle key="m" size={16} aria-hidden />], ["no", g.notAttending, <X key="n" size={16} aria-hidden />],
  ];
  const chosen = opts.find(([a]) => a === answer);
  const via = b.channel === "email" ? t.email : b.channel === "sms" ? "SMS" : "WhatsApp";
  const write = contact && answer && (
    <button type="button" className="inline-flex min-h-11 items-center gap-2 underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4"
      onClick={() => writeToHost(answer)}>
      <MessageCircle size={16} aria-hidden /> {t.message(via)}
    </button>
  );

  if (state === "saved" && chosen) {
    return (
      <div ref={status} role="status" tabIndex={-1} className="pop space-y-2 outline-none" data-rsvp="saved">
        <p className="inline-flex items-center gap-2 text-[1.25em]" style={{ color: "var(--c-accent)" }}>{chosen[2]} {chosen[1]}</p>
        <p>{rsvpKey ? t.saved : t.demo}</p>
        {noting && (
          <form className="mx-auto max-w-xs space-y-2 text-left" onSubmit={(e) => { e.preventDefault(); const n = NoteText.safeParse(new FormData(e.currentTarget).get("note")); void send(chosen[0], { words: n.success ? n.data : "" }); }}>
            <label htmlFor={`${inputId}-note`} className="block text-[.9em] opacity-80">{r.note}</label>
            <textarea id={`${inputId}-note`} name="note" rows={3} autoFocus maxLength={NOTE_MAX} defaultValue={note} className={`${inputClass} resize-none`} />
            <div className="text-center"><button type="submit" {...action}>{r.saveNote}</button></div>
          </form>
        )}
        {!noting && note && <p className="whitespace-pre-line break-words italic">{note}</p>}
        <div className="flex flex-wrap items-center justify-center gap-x-5">
          {rsvpKey && write}
          {!noting && (!rsvpKey || (rsvpKey.replies && !rsvpKey.messagesHost)) && <button type="button" className="min-h-11 underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4" onClick={() => setNoting(true)}>{note ? r.changeNote : r.addNote}</button>}
          <button type="button" className="min-h-11 underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4" onClick={() => { setNoting(false); setNow({ state: "idle", answer }); }}>{t.change}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4" data-rsvp={state}>
      <p className="text-[1.25em]" id={`${inputId}-ask`}>{t.ask}</p>
      {asksName && (
        <div className="mx-auto max-w-xs text-left">
          <label htmlFor={inputId} className="block text-[.9em] opacity-80">{t.name}</label>
          <input ref={input} id={inputId} value={name} maxLength={RSVP_NAME_MAX} autoComplete="name" disabled={state === "saving"}
            aria-invalid={needName || undefined} aria-describedby={needName ? `${inputId}-need` : undefined} className={inputClass}
            onChange={(e) => { setTyped(e.target.value); setNeedName(false); }} />
          {needName && <p id={`${inputId}-need`} role="alert" className="mt-1 text-[.9em]">{t.needName}</p>}
        </div>
      )}
      <div role="group" aria-labelledby={`${inputId}-ask`} className="flex flex-wrap justify-center gap-2">
        {opts.map(([a, label, icon]) => (
          <button key={a} type="button" {...action} aria-pressed={answer === a} disabled={state === "saving"} onClick={() => void send(a)}>
            {state === "saving" && answer === a ? <Loader2 size={16} className="animate-spin" aria-hidden /> : icon}{label}
          </button>
        ))}
      </div>
      <div role="status" className="empty:hidden">
        {state === "saving" && t.saving}
        {state === "full" && <><p>{t.full}</p>{write}</>}
        {state === "failed" && answer && (
          <div className="space-y-1">
            <p>{t.failed}</p>
            <div className="flex flex-wrap items-center justify-center gap-x-5">
              <button type="button" className="min-h-11 font-bold underline underline-offset-4" onClick={() => void send(answer, { again: true })}>{t.retry}</button>
              {write}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
