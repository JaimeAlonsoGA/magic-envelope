"use client";

import { Check, Download, Loader2, MessageCircle, Send, X } from "lucide-react";
import { useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { backdrop } from "@/lib/backdrop";
import { cardStyle } from "@/lib/envelope";
import { InLang } from "@/lib/locale";
import { REPLY_MAX, RSVP_NAME_MAX, ReplyText, RsvpName, type Card, type Lang } from "@/lib/model";
import { haptic, onBack, saveFile } from "@/lib/native";
import { OCCASION } from "@/lib/occasions";
import { homePath } from "@/lib/paths";
import { onePerson, paperOf, replyCard } from "@/lib/reply";
import type { Draft, SendResult } from "@/lib/replying";
import { RADIUS, STYLES, styleName, styleVars, type StyleId } from "@/lib/styles";
import { composeLinks } from "@/lib/actions";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { FrameLayer, TextureLayer } from "../card/frame";
import { slug, useLetterImages } from "../export-stage";
import { Actions } from "../actions";
import { SketchButton, SketchLink } from "../sketch";
import { over } from "./over";
import { Sealing } from "./sealing";

/**
 * Writing back, over the letter being answered: its own paper, a pen already in hand, a name, an envelope that closes
 * and goes. What is typed is kept as it's typed (`onKeep`). Without `onSend` (the host's preview) nothing goes out.
 */
/** PROTOTYPE: who to tell once it's sent. `whatsapp`: a number to open a chat with, the words written. `email`: we write to them. */
export type Notify = { whatsapp?: string; email?: boolean; link: string };

export function Writer({ to, card, lang, draft, onKeep, onSend, onClose, guest, notify }: {
  /** The letter being answered. */
  card: Card;
  /** Who reads it. Empty: we don't know their name. */
  to: string; lang: Lang; draft: Draft; onKeep: (d: Draft) => void; onSend?: (d: Draft) => Promise<SendResult>;
  /** `sent`: it went. */
  onClose: (sent: boolean) => void;
  /** A guest is writing, not the letter's owner. */
  guest: boolean;
  notify?: Notify;
}) {
  const t = REPLY_TEXT[lang], one = onePerson(to), uid = useId();
  const [d, setD] = useState(draft);
  const [step, setStep] = useState<"write" | "sealed" | "reopening" | "sending" | "away" | "sent">("write");
  const [error, setError] = useState<"needText" | "needName" | Exclude<SendResult, "ok"> | null>(null);
  const [told, setTold] = useState<"" | "asked">("");
  const dialog = useRef<HTMLDialogElement>(null), text = useRef<HTMLTextAreaElement>(null), name = useRef<HTMLInputElement>(null), next = useRef<HTMLDivElement>(null);
  const paper = useMemo(() => paperOf(card, d.style), [card, d.style]);
  const s = cardStyle(replyCard(paper, { text: "", name: "" })), behind = backdrop(s);
  const { stage, render, busy: drawing } = useLetterImages();
  const letter = replyCard(paper, d);

  const set = (p: Partial<Draft>) => { const now = { ...d, ...p }; setD(now); setError(null); onKeep(now); };

  /* the phone's back button leaves the page of writing, not the letter */
  const left = useRef(false);
  const leave = () => { if (left.current || step === "sending") return; left.current = true; onClose(step === "sent" || step === "away"); };
  const popped = useEffectEvent(leave);
  const pushed = useRef(false);
  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    if (!pushed.current) { pushed.current = true; history.pushState(null, "", location.href); }
    const pop = () => { if (!pushed.current) return; pushed.current = false; popped(); };
    addEventListener("popstate", pop);
    const off = onBack(() => (history.back(), true));
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { removeEventListener("popstate", pop); off(); root.style.overflow = was; };
  }, []);
  const close = () => { if (step === "sending") return; if (pushed.current) history.back(); else leave(); };

  // as tall as what's written, where the browser doesn't do it by itself
  useLayoutEffect(() => {
    const el = text.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [d.text, step, d.style]);
  useEffect(() => {
    if (step === "write") text.current?.focus({ preventScroll: true });
    if (step === "sent") next.current?.focus({ preventScroll: true });
  }, [step]);

  const seal = () => {
    haptic();
    if (!ReplyText.safeParse(d.text).success) { setError("needText"); text.current?.focus(); return; }
    if (!RsvpName.safeParse(d.name).success) { setError("needName"); name.current?.focus(); return; }
    dialog.current!.scrollTop = 0;
    void send();
  };
  const send = async () => {
    setStep("sending");
    const [r] = await Promise.all([onSend ? onSend(d) : Promise.resolve("ok" as const), new Promise((w) => setTimeout(w, 1300))]); // the envelope closes as it goes
    if (r !== "ok") { setError(r); setStep("sealed"); haptic("warn"); return; }
    haptic("success");
    setStep("away");
    setTimeout(() => setStep("sent"), 640);
  };
  const download = async () => void saveFile(`${slug(d.name)}.jpg`, await render(letter, location.origin, undefined, "jpeg"));

  const bar = "sticky top-0 z-50 flex items-center gap-2 px-3 pt-[max(.5rem,env(safe-area-inset-top))]";
  const line = "min-h-11 bg-transparent placeholder:text-[var(--c-ink)] placeholder:opacity-60";
  return (
    <dialog ref={dialog} lang={lang} aria-labelledby={`${uid}-title`} onCancel={(e) => { e.preventDefault(); close(); }} data-writer={step}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain font-hand" style={{ ...over(behind.ink), background: behind.background }}>
      <InLang lang={lang}>
        <h1 id={`${uid}-title`} className="sr-only">{step === "sent" ? t.sent : to ? `${t.letter} · ${t.to(to)}` : t.letter}</h1>
        {step === "write" && (
          <>
            <header className={bar}>
              <SketchButton size="icon" seed="leave" aria-label={t.leave} title={t.leave} onClick={close} className="rounded-md" style={{ background: behind.color }}><X size={20} aria-hidden /></SketchButton>
            </header>
            <form noValidate onSubmit={(e) => { e.preventDefault(); seal(); }} className="px-3 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
              <div style={styleVars(s)} data-paper={paper.style} className={`relative mx-auto flex min-h-[min(32rem,68dvh)] w-full max-w-[36rem] flex-col overflow-hidden ${RADIUS[s.frame]} shadow-[0_24px_48px_-20px_rgb(0_0_0/.35)]`}>
                <TextureLayer texture={s.texture} /><FrameLayer frame={s.frame} />
                <div className="relative flex flex-1 flex-col gap-6 px-8 py-14 sm:px-14 sm:py-16" style={{ color: "var(--c-ink)", fontFamily: "var(--c-body)" }}>
                  <textarea ref={text} aria-label={t.letter} placeholder={t.ph} value={d.text} maxLength={REPLY_MAX} aria-invalid={error === "needText" || undefined} aria-describedby={error === "needText" ? `${uid}-need` : undefined}
                    onChange={(e) => set({ text: e.target.value })} autoCapitalize="sentences"
                    className={`${line} min-h-48 w-full flex-1 resize-none leading-relaxed [field-sizing:content]`} style={{ fontSize: "calc(1.125rem * var(--c-body-scale))", caretColor: "var(--c-accent)" }} />
                  {error === "needText" && <p id={`${uid}-need`} role="alert">{t.needText}</p>}
                  <div className="ml-auto w-full max-w-[16rem] text-right">
                    <input ref={name} aria-label={t.name} placeholder={t.name} value={d.name} maxLength={RSVP_NAME_MAX} autoComplete="name" aria-invalid={error === "needName" || undefined} aria-describedby={error === "needName" ? `${uid}-sign` : undefined}
                      onChange={(e) => set({ name: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
                      className={`${line} w-full border-b-2 border-dotted border-[color-mix(in_srgb,var(--c-ink)_45%,transparent)] text-right focus:border-solid focus:border-[var(--c-accent)]`}
                      style={{ fontFamily: "var(--c-sign)", color: "var(--c-accent)", fontSize: "calc(1.7rem * var(--c-body-scale))" } as CSSProperties} />
                    {error === "needName" && <p id={`${uid}-sign`} role="alert" className="mt-1">{t.needName}</p>}
                  </div>
                </div>
              </div>
              <div className="mx-auto mt-5 flex max-w-[36rem] flex-col items-center gap-4 text-center">
                <Papers value={paper.style} choices={[card.style, ...OCCASION[card.kind].styles.filter((x) => x !== card.style)].slice(0, 5)} lang={lang} onPick={(style) => set({ style: style === card.style ? undefined : style })} />
                <SketchButton type="submit" tone="primary" size="lg" seed="seal"><Send size={20} aria-hidden /> {t.send}</SketchButton>
                <p className="text-base opacity-80">{t.only(one)}</p>
              </div>
            </form>
          </>
        )}
        {(step === "sealed" || step === "reopening" || step === "sending" || step === "away") && (
          <Sealing card={letter} away={step === "away"} reopen={step === "reopening"} onOpened={() => setStep("write")}>
            {step !== "away" && <>
              <div role="alert" className="empty:hidden">{error && error !== "needText" && error !== "needName" && t.error[error]}</div>
              <Actions className="gap-3">
                <SketchButton size="lg" seed="more" aria-disabled={step === "sending"} onClick={() => { if (step === "sealed") { setError(null); setStep("reopening"); } }}>{t.edit}</SketchButton>
                <SketchButton tone="primary" size="lg" seed="send" aria-disabled={step === "sending"} onClick={() => { if (step === "sealed") void send(); }}>
                  {step === "sending" ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Send size={20} aria-hidden />} {step === "sending" ? t.sending : t.send}
                </SketchButton>
              </Actions>
              <p className="text-base">{t.only(one)}</p>
            </>}
          </Sealing>
        )}
        {step === "sent" && (
          <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 py-10 text-center">
            <div ref={next} tabIndex={-1} role="status" className="pop max-w-md space-y-2 outline-none">
              <p className="text-3xl font-bold">{onSend ? t.sent : t.demo}</p>
            </div>
            {(() => {
              const wa = onSend && notify?.whatsapp ? composeLinks("whatsapp", notify.whatsapp, TELL.waText(guest, notify.link)) : null;
              return (
                <Actions className="gap-3">
                  <SketchButton size="icon" seed="keep" aria-label={t.keep} title={t.keep} disabled={drawing} onClick={() => void download().catch(() => {})}>{drawing ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Download size={18} aria-hidden />}</SketchButton>
                  {wa && <SketchLink href={wa.app} external tone="primary" seed="wa"><MessageCircle size={18} aria-hidden /> {TELL.wa(one)}</SketchLink>}
                  <SketchButton tone={wa ? "plain" : "primary"} seed="done" onClick={close}>{t.done}</SketchButton>
                </Actions>
              );
            })()}
            {onSend && notify && <Tell notify={notify} to={one} guest={guest} told={told} onAsk={() => setTold("asked")} />}
            {guest && onSend && <QuietLink href={homePath(lang)}>{t.own}</QuietLink>}
          </div>
        )}
        {stage}
      </InLang>
    </dialog>
  );
}

/** The one quiet line for whoever would like to do the same. */
const QuietLink = ({ href, children }: { href: string; children: string }) => (
  <a href={href} className="mt-4 inline-flex min-h-11 items-center underline decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 focus-visible:outline-current">{children}</a>
);

/* ───────────── PROTOTYPE ───────────── */

/** The paper, in one tap: a few round swatches, the letter's own first. Nothing to open. */
function Papers({ value, choices, lang, onPick }: { value: StyleId; choices: StyleId[]; lang: Lang; onPick: (s: StyleId) => void }) {
  return (
    <div role="radiogroup" aria-label="Papel" className="flex items-center gap-3">
      {choices.map((s) => {
        const st = STYLES[s], on = s === value;
        return (
          <button key={s} type="button" role="radio" aria-checked={on} aria-label={styleName(s, lang)} title={styleName(s, lang)} onClick={() => onPick(s)}
            className={`grid size-11 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-current ${on ? "ring-2 ring-current ring-offset-2 ring-offset-transparent" : "opacity-85 hover:opacity-100"}`}>
            <span className="grid size-9 place-items-center rounded-full border" style={{ background: st.paper, borderColor: st.accent }}>
              {on ? <Check size={16} style={{ color: st.accent }} aria-hidden /> : <span className="size-2.5 rounded-full" style={{ background: st.wax }} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const TELL = {
  wa: (n: string) => (n ? `Avisar a ${n}` : "Avisar"),
  waText: (guest: boolean, link: string) => (guest ? `Te he respondido a tu carta ✉️ ${link}` : `Te he contestado ✉️ ${link}`),
  emailed: (n: string) => (n ? `${n} recibirá un aviso por email.` : "Recibirá un aviso por email."),
  askMe: "Avísame si responde", me: "Tu email", asked: "Te avisaremos.",
};

/** After sending: the one way to let them know, if there is one. The guest may leave an address to hear back. */
function Tell({ notify, to, guest, told, onAsk }: { notify: Notify; to: string; guest: boolean; told: "" | "asked"; onAsk: () => void }) {
  const [mail, setMail] = useState("");
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-3">
      {notify.email && <p className="text-base"><Check size={16} className="mr-1 inline" aria-hidden />{TELL.emailed(to)}</p>}
      {guest && (told === "asked" ? <p role="status" className="text-base"><Check size={16} className="mr-1 inline" aria-hidden />{TELL.asked}</p> : (
        <form className="flex w-full items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (/.+@.+\..+/.test(mail)) onAsk(); }}>
          <input type="email" aria-label={TELL.me} placeholder={TELL.me} value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email"
            className="min-h-11 min-w-0 flex-1 border-b-2 border-dotted border-current bg-transparent px-1 text-lg placeholder:text-current placeholder:opacity-60 focus:border-solid focus:outline-none" />
          <SketchButton type="submit" seed="askme">{TELL.askMe}</SketchButton>
        </form>
      ))}
    </div>
  );
}
