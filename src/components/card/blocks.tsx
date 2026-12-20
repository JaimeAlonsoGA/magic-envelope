"use client";

import { SpotifyClip } from "./spotify-clip";
import { clipOf, spotifyUri } from "@/lib/music";

import {
  CalendarPlus, Camera, Check, Copy, Gift, Link2, Map as MapIcon, MapPin, Music, Shirt, Video,
} from "lucide-react";
import QRCode from "qrcode";
import { Fragment, useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import {
  dateParts, formatDate, googleCalendarUrl, hostOf, icsFile, mapsEmbed, mapsUrl, musicEmbed,
} from "@/lib/actions";
import { BLOCK_ICON, DIGITAL_ONLY, countdownTarget, isEmpty, rsvpContact } from "@/lib/blocks";
import { val } from "@/lib/fields";
import { displayImageSrc } from "@/lib/media";
import { useFlash, useHydrated } from "@/lib/hooks";
import { t } from "@/lib/i18n";
import { useUI } from "@/lib/locale";
import type { Block, BlockOf, Card } from "@/lib/model";
import { copy, haptic, isNative, saveFile } from "@/lib/native";
import { SHAPE, type Resolved } from "@/lib/styles";
import { fallbackName, splitName } from "@/lib/personalize";
import { whenTime } from "@/lib/when";
import { Stamp } from "../craft";
import { ReplyBlock } from "../reply/reply-block";
import { Placeholder } from "../selectable";
import { Actions } from "../actions";
import { RsvpForm, type RsvpKey } from "./rsvp";
import { Surprise } from "./surprise";
import { VideoPlayer } from "./video";
import { runs } from "@/lib/rich";

export type Ctx = {
  card: Card; style: Resolved; title: string; shareUrl: string; where?: string;
  /** Render target is an image/print: no buttons, maps, embeds or live counters. */
  flat: boolean;
  guestName?: string; // this letter's guest, if any
  editing?: boolean; // show the {name} token as a visible field
  /** The block whose title is the page's own (h1): the first heading, when the letter is the page. */
  pageTitle?: string;
  /** On a guest's page: where an RSVP answer is recorded for the host. */
  rsvpKey?: RsvpKey;
};

/** Should this block show its digital actions here? Off in images/print, or when the block opts out. */
const live = (ctx: Ctx, b: { interactive?: boolean }) => !ctx.flat && b.interactive !== false;

/**
 * Emoji sequences, including a variation selector (❤️ is ❤ + FE0F) and ZWJ runs.
 * The export browser has no color-emoji font, so these become images there.
 */
const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*/gu;

function twemojiSrc(grapheme: string) {
  const cps = [...grapheme].map((c) => c.codePointAt(0)!.toString(16)).filter((cp) => cp !== "fe0f" && cp !== "fe0e");
  return `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${cps.join("-")}.svg`;
}

/** User text. Flat exports swap emoji for images; a missing glyph would otherwise vanish from the PNG. */
export function Glyphs({ text, flat }: { text: string; flat: boolean }) {
  if (!flat) return <>{text}</>;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(EMOJI)) {
    const i = m.index;
    if (i > last) out.push(text.slice(last, i));
    out.push(
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i} alt={m[0]} src={twemojiSrc(m[0])} crossOrigin="anonymous" loading="eager" draggable={false} className="inline-block h-[1em] w-[1em] align-[-0.15em]" />,
    );
    last = i + m[0].length;
  }
  if (!out.length) return <>{text}</>;
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Text with the guest's name injected. In the editor the name is marked as a field. */
function Named({ text, ctx }: { text: string; ctx: Ctx }) {
  const ui = useUI();
  const parts = splitName(text);
  if (parts.length === 1) return <Glyphs text={text} flat={ctx.flat} />;
  const name = ctx.guestName?.trim() || fallbackName(ctx.card);
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          <Glyphs text={p} flat={ctx.flat} />
          {i < parts.length - 1 && (ctx.editing
            ? <span className="rounded-sm underline decoration-dotted decoration-2 underline-offset-4" title={ui.guestName}>{name}</span>
            : <Glyphs text={name} flat={ctx.flat} />)}
        </Fragment>
      ))}
    </>
  );
}

const LINK_ICON = { link: Link2, gift: Gift, music: Music, video: Video, map: MapIcon, camera: Camera };

/* ───────────── Primitives: shapes come from the style's tokens (lib/styles.ts) ───────────── */

/** Box (countdown digits, QR) in the style's shape. */
function Framed({ ctx, className = "", children }: { ctx: Ctx; className?: string; children: ReactNode }) {
  return <div className={`${SHAPE[ctx.style.shape].box} ${className}`}>{children}</div>;
}

const actionLook = (ctx: Ctx) => ({
  className: `inline-flex min-h-11 max-w-full items-center justify-center gap-2 break-words text-center leading-tight [&>svg]:shrink-0 px-5 py-1.5 text-[calc(.95rem*var(--c-body-scale))] transition-[background-color,transform,box-shadow,filter] duration-150
    active:scale-[.97] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-4 ${SHAPE[ctx.style.shape].action}`,
  style: { fontFamily: "var(--c-body)" },
});

/** Guest action (calendar, directions, RSVP…). Link when `href`, button otherwise. All of the letter's are equally wide. */
function Action({ ctx, href, onClick, children }: { ctx: Ctx; href?: string; onClick?: (e?: MouseEvent<HTMLAnchorElement>) => void; children: ReactNode }) {
  // https stays in the browser. mailto/sms are only the phone fallback, so they must not open a blank tab.
  const web = !!href && /^https?:/i.test(href);
  const { className: cls, style: font } = actionLook(ctx);
  if (href) return <Actions column><a href={href} {...(web ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={cls} style={font} onClick={(e) => { haptic(); onClick?.(e); }}>{children}</a></Actions>;
  return <Actions column><button type="button" className={cls} style={font} onClick={() => { haptic(); onClick?.(); }}>{children}</button></Actions>;
}

const Body = ({ children, className = "", italic = false }: { children: ReactNode; className?: string; italic?: boolean }) => (
  <p className={`leading-relaxed ${className}`} style={{ fontFamily: "var(--c-body)", fontSize: "calc(1.125rem * var(--c-body-scale))", fontStyle: italic ? "italic" : "normal" }}>{children}</p>
);
const Icon = ({ as: I }: { as: typeof Gift }) => <I className="mx-auto" size={22} strokeWidth={1.5} style={{ color: "var(--c-accent)" }} />;
const headFont = { fontFamily: "var(--c-head)", fontWeight: "var(--c-head-weight)", letterSpacing: "var(--c-head-tracking)", textTransform: "var(--c-head-case)" } as CSSProperties;
/** Secondary headings (date, place name, digits): the title face unless it's display-only. */
const subFont = { ...headFont, fontFamily: "var(--c-sub)", textTransform: "none" } as CSSProperties;

/** Renders one block. With `ghost`, empty blocks show a labelled placeholder (editor, template previews). */
export function RenderBlock({ b, ctx, ghost }: { b: Block; ctx: Ctx; ghost?: boolean }) {
  if (isEmpty(b, ctx.card, ctx.flat)) return ghost ? <Ghost b={b} digitalOnly={ctx.flat && DIGITAL_ONLY.has(b.type)} /> : null;
  switch (b.type) {
    case "heading": {
      const rem = { md: 1.5, lg: 2.1, xl: 2.8 }[b.size];
      const H = ctx.pageTitle === b.id ? "h1" : "h2";
      return (
        <H className="text-balance break-words text-center leading-[1.2]"
          style={{ ...headFont, fontStyle: b.italic ? "italic" : "normal", color: "var(--c-accent)", fontSize: `calc(clamp(${rem * 0.8}rem, ${rem * 3.4}vw, ${rem}rem) * var(--c-head-scale))` }}>
          <Named text={b.text} ctx={ctx} />
        </H>
      );
    }
    case "text":
      return (
        <Body italic={b.italic} className={`whitespace-pre-line text-pretty break-words ${b.align === "center" ? "text-center" : ""}`}>
          {runs(b.text).map((r, i) => (r.bold ? <strong key={i} className="font-bold"><Named text={r.text} ctx={ctx} /></strong> : <Named key={i} text={r.text} ctx={ctx} />))}
        </Body>
      );
    case "image": {
      const shape = { wide: "aspect-video w-full rounded-sm", square: "aspect-square w-full rounded-sm", round: "mx-auto aspect-square w-48 rounded-full" }[b.shape];
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={displayImageSrc(val("url", b.src)!)} alt="" decoding="async" className={`${shape} bg-black/5 object-cover`} />;
    }
    case "date": return <DateB b={b} ctx={ctx} />;
    case "place": return <Place b={b} ctx={ctx} />;
    case "countdown": return <Countdown b={b} ctx={ctx} />;
    case "link": {
      const LIcon = LINK_ICON[b.icon];
      const href = val("url", b.href)!;
      if (!live(ctx, b))
        return (
          <p className="flex items-center justify-center gap-2 text-center" style={{ fontFamily: "var(--c-body)" }}>
            <LIcon size={16} style={{ color: "var(--c-accent)" }} />
            {b.label.trim() && <span><Glyphs text={b.label.trim()} flat={ctx.flat} /> ·</span>}<span className="opacity-80">{hostOf(href)}{new URL(href).pathname.replace(/\/$/, "")}</span>
          </p>
        );
      return <Action ctx={ctx} href={href}><LIcon size={17} /><span className="min-w-0">{b.label.trim() ? <Glyphs text={b.label.trim()} flat={ctx.flat} /> : hostOf(href)}</span></Action>;
    }
    case "qr": return <Qr b={b} ctx={ctx} />;
    case "rsvp": return <Rsvp b={b} ctx={ctx} />;
    case "reply":
      return <ReplyBlock card={ctx.card} guestName={ctx.guestName} link={ctx.rsvpKey && { id: ctx.rsvpKey.id, g: ctx.rsvpKey.g }} open={!ctx.rsvpKey || !!ctx.rsvpKey.replies} action={actionLook(ctx)} />;
    case "agenda": return <Agenda b={b} flat={ctx.flat} />;
    case "dress": return <Dress b={b} flat={ctx.flat} />;
    case "gift": {
      const href = val("url", b.href);
      return (
        <div className="space-y-3 text-center">
          <Icon as={Gift} />
          {b.text && <Body><Glyphs text={b.text} flat={ctx.flat} /></Body>}
          {b.iban?.trim() && (live(ctx, b)
            ? <CopyLine value={b.iban.trim()} label={t(ctx.card.lang).guest.copied} />
            : <p className="break-all font-mono text-sm">{b.iban.trim()}</p>)}
          {href && (live(ctx, b)
            ? <div><Action ctx={ctx} href={href}><Gift size={16} /><span className="min-w-0">{hostOf(href)}</span></Action></div>
            : <p className="text-sm opacity-80">{hostOf(href)}</p>)}
        </div>
      );
    }
    case "signature":
      if (!b.hand && !b.line && !b.name?.trim())
        return <p className="text-right" style={{ fontFamily: "var(--c-sign)", color: "var(--c-accent)", fontSize: "calc(1.9rem * var(--c-body-scale))" }}><Named text={b.text} ctx={ctx} /></p>;
      return <Signature b={b} ctx={ctx} />;
    case "divider": return <Divider style={b.style} />;
    case "stamp": return <Stamp id={b.stamp as Exclude<typeof b.stamp, "">} className="mx-auto h-24 w-auto" />;
    case "video": return <VideoPlayer src={b.src} poster={b.poster} autoplay={b.autoplay} flat={ctx.flat} lang={ctx.card.lang} />;
    case "surprise": return <Surprise b={b} flat={ctx.flat} lang={ctx.card.lang} action={actionLook(ctx)} />;
    case "music": {
      const song = spotifyUri(b.href);
      if (song && clipOf(b)) return <SpotifyClip uri={song} start={b.start} end={b.end} title={t(ctx.card.lang).guest.musicFrame} />;
      return <iframe src={musicEmbed(b.href, b)!} title={t(ctx.card.lang).guest.musicFrame} className="no-print h-[152px] w-full rounded-xl border-0" loading="lazy" allow="autoplay; clipboard-write; encrypted-media" />;
    }
  }
}

/**
 * A signature as it is signed: the name in the style's own hand, leaning a little, over an optional line and a name
 * printed small. It sits to the right, as a letter is signed.
 */
function Signature({ b, ctx }: { b: BlockOf<"signature">; ctx: Ctx }) {
  const printed = b.name?.trim();
  return (
    <div className="ml-auto w-fit max-w-full text-center" data-signature>
      <p className={`break-words px-3 leading-[1.25] ${b.hand ? "-rotate-[3deg]" : ""}`}
        style={{ fontFamily: b.hand ? "var(--c-hand)" : "var(--c-sign)", color: "var(--c-accent)", fontSize: b.hand ? "calc(1.9rem * var(--c-hand-scale))" : "calc(1.9rem * var(--c-body-scale))" }}>
        <Named text={b.text} ctx={ctx} />
      </p>
      {b.line && <span aria-hidden className="mx-auto -mt-1 block h-px min-w-36 opacity-45" style={{ background: "var(--c-ink)" }} />}
      {printed && <p className="mt-1.5 text-[.8rem] uppercase tracking-[.16em] opacity-75" style={{ fontFamily: "var(--c-body)" }}><Named text={printed} ctx={ctx} /></p>}
    </div>
  );
}

function Ghost({ b, digitalOnly }: { b: Block; digitalOnly?: boolean }) {
  const ui = useUI();
  return <Placeholder icon={BLOCK_ICON[b.type]} label={ui.blocks[b.type]} note={digitalOnly ? ui.linkOnly : undefined} />;
}

function DateB({ b, ctx }: { b: BlockOf<"date">; ctx: Ctx }) {
  const { lang } = ctx.card;
  const p = dateParts(b.start, lang)!;
  const end = whenTime(b.end) > whenTime(b.start) ? dateParts(b.end!, lang) : null;
  // Decided at click time (no hydration mismatch): Apple devices & the native app get an .ics, others Google Calendar.
  const add = () => {
    // The installed app and iPhone/iPad use the calendar file. A desktop browser, including a Mac, opens Google Calendar.
    if (isNative() || /iPhone|iPad/.test(navigator.userAgent)) saveFile("invite.ics", icsFile(b, ctx.title, ctx.where, ctx.shareUrl));
    else window.open(googleCalendarUrl(b, ctx.title, ctx.where), "_blank", "noopener");
  };
  return (
    <div className="space-y-1.5 text-center">
      <div className="text-xs uppercase tracking-[.3em] opacity-70">{p.weekday}</div>
      <div className="first-letter:uppercase" style={{ ...subFont, fontSize: "calc(1.5rem * var(--c-sub-scale))" }}>{p.date}</div>
      {p.time && (
        <div style={{ fontFamily: "var(--c-body)", color: "var(--c-accent)", fontSize: "calc(1.5rem * var(--c-body-scale))" }}>
          {p.time}{end && end.date === p.date && end.time && ` – ${end.time}`}
        </div>
      )}
      {end && end.date !== p.date && <div className="opacity-80">→ {[end.date, end.time].filter(Boolean).join(", ")}</div>}
      {live(ctx, b) && <div className="no-print pt-2"><Action ctx={ctx} onClick={add}><CalendarPlus size={16} />{t(lang).guest.calendar}</Action></div>}
    </div>
  );
}

/** The name is a label; only the address drives the map and directions. */
function Place({ b, ctx }: { b: BlockOf<"place">; ctx: Ctx }) {
  const address = b.address.trim();
  // "Finca La Alameda" / "Finca La Alameda": say it once
  const same = (x: string) => x.trim().toLowerCase().replace(/[\s.,]+/g, " ");
  const showAddress = address && same(address) !== same(b.name);
  return (
    <div className="space-y-2 text-center">
      <Icon as={MapPin} />
      {b.name.trim() && <div style={{ ...subFont, fontSize: "calc(1.5rem * var(--c-sub-scale))" }}><Glyphs text={b.name} flat={ctx.flat} /></div>}
      {showAddress && <div className="opacity-80" style={{ fontFamily: "var(--c-body)", fontSize: "calc(1rem * var(--c-body-scale))" }}><Glyphs text={address} flat={ctx.flat} /></div>}
      {address && live(ctx, b) && (
        <>
          <iframe title={t(ctx.card.lang).guest.mapFrame} src={mapsEmbed(address)} loading="lazy" className="no-print mt-3 h-44 w-full rounded-sm border-0" />
          <div className="no-print pt-2"><Action ctx={ctx} href={mapsUrl(address)}><MapIcon size={16} />{t(ctx.card.lang).guest.map}</Action></div>
        </>
      )}
    </div>
  );
}

function Countdown({ b, ctx }: { b: BlockOf<"countdown">; ctx: Ctx }) {
  const hydrated = useHydrated();
  const [now, setNow] = useState(() => Date.now());
  const target = whenTime(countdownTarget(ctx.card, b.to));
  const done = hydrated && now >= target;
  useEffect(() => {
    if (done) return;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [done]);
  const g = t(ctx.card.lang).guest;
  if (done) return <div className="text-center" style={{ ...headFont, color: "var(--c-accent)", fontSize: "calc(1.9rem * var(--c-head-scale))" }}>{g.today}</div>;
  const left = Math.max(0, target - now);
  const parts = [
    [Math.floor(left / 864e5), g.days], [Math.floor(left / 36e5) % 24, g.hours],
    [Math.floor(left / 6e4) % 60, g.minutes], [Math.floor(left / 1e3) % 60, g.seconds],
  ] as const;
  return (
    <div className="flex justify-center gap-2 sm:gap-3" role="timer">
      {parts.map(([n, label], i) => (
        <Framed key={i} ctx={ctx} className="w-[4.25rem] py-2.5 text-center sm:w-20">
          <div className="tabular-nums leading-none" style={{ ...subFont, fontSize: "calc(1.85rem * var(--c-sub-scale))" }}>{hydrated ? String(n).padStart(2, "0") : "··"}</div>
          <div className="mt-1.5 text-[.65rem] uppercase tracking-[.15em] opacity-70">{label}</div>
        </Framed>
      ))}
    </div>
  );
}

function Qr({ b, ctx }: { b: BlockOf<"qr">; ctx: Ctx }) {
  const target = b.data.trim() || ctx.shareUrl; // any text is fine: it's only encoded, never linked
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    if (target) QRCode.toString(target, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: ctx.style.ink, light: "#0000" } })
      .then((s) => live && setSvg(s)).catch(() => {});
    return () => { live = false; };
  }, [target, ctx.style.ink]);
  return (
    <div className="text-center">
      <Framed ctx={ctx} className="mx-auto inline-block p-4">
        {/* qrcode generates the SVG from our own string: safe to inline */}
        <div className="h-36 w-36 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      </Framed>
      <div className="mt-2 text-sm opacity-75">{b.caption || t(ctx.card.lang).guest.scan}</div>
    </div>
  );
}

function Rsvp({ b, ctx }: { b: BlockOf<"rsvp">; ctx: Ctx }) {
  const g = t(ctx.card.lang).guest;
  const contact = rsvpContact(b);
  const deadline = val("date", b.deadline) && <div className="text-sm opacity-80">{g.deadline} {formatDate(b.deadline!, ctx.card.lang, { day: "numeric", month: "long" })}</div>;
  if (!live(ctx, b)) {
    // Printed RSVP: who to answer and how, as text (a block without a contact never gets here).
    const via = !contact ? "" : b.channel === "email" ? contact : `${b.channel === "whatsapp" ? "WhatsApp " : ""}${contact.replace(/^(\+\d{2})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4")}`;
    return (
      <div className="space-y-1 text-center">
        <div style={{ ...subFont, fontSize: "calc(1.2rem * var(--c-sub-scale))" }}>{g.rsvpFlat}</div>
        <div className="opacity-85" style={{ fontFamily: "var(--c-body)" }}>{via}</div>
        {deadline}
      </div>
    );
  }
  return (
    <div className="no-print space-y-3 text-center" style={{ fontFamily: "var(--c-body)", fontSize: "calc(1rem * var(--c-body-scale))" }}>
      <RsvpForm b={b} g={g} card={ctx.card} title={ctx.title} guestName={ctx.guestName} rsvpKey={ctx.rsvpKey} action={actionLook(ctx)}
        inputClass="min-h-11 w-full rounded-none border-b-2 border-[color-mix(in_srgb,var(--c-ink)_45%,transparent)] bg-transparent text-[1.15em] focus:border-[var(--c-accent)]" />
      {deadline}
    </div>
  );
}

/** Schedule as a vertical timeline: time on the left, a dot on the line, what happens on the right. */
function Agenda({ b, flat }: { b: BlockOf<"agenda">; flat: boolean }) {
  const items = b.items.filter((i) => i.what.trim());
  return (
    <ol className="mx-auto w-fit max-w-full">
      {items.map((i, n) => (
        <li key={n} className="grid grid-cols-[4rem_1.25rem_1fr] items-start">
          <span className="pt-0.5 text-right text-sm tabular-nums opacity-80" style={{ fontFamily: "var(--c-body)" }}>{i.time}</span>
          <span className="relative flex h-full justify-center" aria-hidden>
            {n < items.length - 1 && <span className="absolute bottom-0 top-3 w-px bg-[var(--c-accent)] opacity-40" />}
            <span className="relative mt-2 h-2 w-2 rounded-full bg-[var(--c-accent)]" />
          </span>
          <span className="pb-4 leading-snug" style={{ fontFamily: "var(--c-body)", fontSize: "calc(1.125rem * var(--c-body-scale))" }}><Glyphs text={i.what} flat={flat} /></span>
        </li>
      ))}
    </ol>
  );
}

/** Dress code as a moodboard of references. */
function Dress({ b, flat }: { b: BlockOf<"dress">; flat: boolean }) {
  return (
    <div className="space-y-4 text-center">
      <Icon as={Shirt} />
      {b.text && <Body><Glyphs text={b.text} flat={flat} /></Body>}
      {b.board.length > 0 && (
        <ul className="mx-auto grid max-w-sm grid-cols-3 gap-2">
          {b.board.map((it, i) => (
            <li key={i} className="grid aspect-square place-items-center overflow-hidden rounded-sm ring-1 ring-[color-mix(in_srgb,var(--c-ink)_12%,transparent)]"
              style={it.kind === "color" ? { background: it.value } : { background: "color-mix(in srgb, var(--c-ink) 4%, transparent)" }}>
              {it.kind === "emoji" && <span className="text-4xl"><Glyphs text={it.value} flat={flat} /></span>}
              {it.kind === "text" && <span className="px-2 text-sm leading-tight" style={{ fontFamily: "var(--c-body)" }}>{it.value}</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {it.kind === "image" && val("url", it.value) && <img src={displayImageSrc(val("url", it.value)!)} alt="" className="h-full w-full object-cover" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CopyLine({ value, label }: { value: string; label: string }) {
  const [ok, flash] = useFlash();
  return (
    <button type="button" onClick={() => copy(value).then((y) => y && flash())}
      className="inline-flex max-w-full items-center gap-2 break-all rounded px-2 py-1 font-mono text-sm underline decoration-dotted underline-offset-4 hover:bg-[color-mix(in_srgb,var(--c-accent)_10%,transparent)]">
      {ok ? <><Check size={14} /> {label}</> : <><Copy size={14} className="shrink-0" /> {value}</>}
    </button>
  );
}

/** Dividers: symmetric, thin, accent-colored. */
export function Divider({ style }: { style: BlockOf<"divider">["style"] }) {
  if (style === "line") return <hr className="mx-auto w-2/5 border-t border-[var(--c-accent)] opacity-60" />;
  if (style === "stars")
    return (
      <div className="flex items-center justify-center gap-3" style={{ color: "var(--c-accent)" }} aria-hidden>
        <span className="h-px w-14 bg-current opacity-50" />
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" aria-hidden>
          <path fill="currentColor" d="M8 .8 9.35 6.65 15.2 8 9.35 9.35 8 15.2 6.65 9.35.8 8 6.65 6.65Z" />
        </svg>
        <span className="h-px w-14 bg-current opacity-50" />
      </div>
    );
  return (
    <svg viewBox="0 0 200 20" className="mx-auto h-5 w-52 max-w-full" style={{ color: "var(--c-accent)" }} aria-hidden>
      {/* tapered rules, a lozenge flanked by two dots, small terminal dots */}
      <path d="M86 9.4 Q52 9.8 16 10 Q52 10.2 86 10.6 Z M114 9.4 Q148 9.8 184 10 Q148 10.2 114 10.6 Z" fill="currentColor" />
      <path d="M100 4.5 L105.5 10 L100 15.5 L94.5 10 Z" fill="currentColor" />
      <circle cx="90" cy="10" r="1.6" fill="currentColor" /><circle cx="110" cy="10" r="1.6" fill="currentColor" />
      <circle cx="12" cy="10" r="1.1" fill="currentColor" /><circle cx="188" cy="10" r="1.1" fill="currentColor" />
    </svg>
  );
}
