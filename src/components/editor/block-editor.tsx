"use client";

import {
  AlignCenter, AlignLeft, Camera, Clapperboard, Crop, Image as ImageIcon, Link2, Loader2, Mail, MessageCircle, MessageSquare, Palette,
  Gift, Plus, Smile, Ticket, Trash2, Type, Upload, Wand2, X,
} from "lucide-react";
import { useRef, useState } from "react";
import { musicEmbed } from "@/lib/actions";
import { countdownTarget, soon } from "@/lib/blocks";
import { val } from "@/lib/fields";
import { imagine, uploadImage, uploadPhoto } from "@/lib/image.client";
import { shapeFor } from "@/lib/framing";
import { displayImageSrc } from "@/lib/media";
import { useLang, useUI } from "@/lib/locale";
import { RSVP_CHANNELS, SURPRISE_ICONS, type Block, type BlockOf, type BoardItem, type Card } from "@/lib/model";
import { pickPhoto } from "@/lib/native";
import type { Focus } from "@/lib/suggest";
import type { UIText } from "@/lib/ui";
import { REPLY_TEXT } from "@/lib/ui-reply";
import { parseWhen, whenTime } from "@/lib/when";
import { imagePromptKey } from "../assistant";
import { StampEditor } from "./stamp-editor";
import { Framer } from "./framer";
import { Photo } from "../card/photo";
import { SketchButton } from "../sketch";
import { Actions } from "../actions";
import { Choice, Field, Switch } from "./field";
import { Expand } from "../expand";
import { CONTENT_TEXT } from "@/lib/ui-content";
import { videoSource } from "@/lib/video";
import { CLIP_SECONDS, canClip, clock, linkStart, readClock, youtubeId } from "@/lib/music";
import { MUSIC_TEXT } from "@/lib/ui-music";
import { uploadVideo } from "@/lib/image.client";

type Setter<T extends Block["type"]> = (patch: Partial<BlockOf<T>>) => void;

/* ───────────── Editors ───────────── */

/** `looks`: the words are written elsewhere (on the envelope itself), so only how they look. */
type Looks = { looks?: boolean };

/** `limit`: a character/line budget (envelope slots). Letters grow freely and pass none. */
export function BlockEditor({ b, set, card, limit, focus, looks }: Looks & { b: Block; set: (patch: Partial<Block>) => void; card: Card; limit?: { chars: number; lines: number }; focus?: Focus }) {
  const bounded = (patch: Partial<Block>) => {
    if (limit && "text" in patch && typeof patch.text === "string")
      patch = { ...patch, text: patch.text.split("\n").slice(0, limit.lines).join("\n").slice(0, limit.chars) } as Partial<Block>;
    set(patch);
  };
  return <BlockFields b={b} set={bounded} card={card} limit={limit} focus={focus} looks={looks} />;
}

function BlockFields({ b, set, card, limit, focus, looks }: Looks & { b: Block; set: (patch: Partial<Block>) => void; card: Card; limit?: { chars: number; lines: number }; focus?: Focus }) {
  const ui = useUI(), lang = useLang();
  switch (b.type) {
    case "heading":
      return (
        <div className="space-y-4">
          {!looks && <Field value={b.text} onChange={(text) => set({ text })} placeholder={ui.headingPh} autoFocus guestName maxLength={limit?.chars} />}
          <Choice label={ui.size} value={b.size} onChange={(size) => set({ size })} options={[["md", ui.sizes.md], ["lg", ui.sizes.lg], ["xl", ui.sizes.xl]]} />
          <Switch checked={b.italic} onChange={(italic) => set({ italic })}>{ui.italic}</Switch>
        </div>
      );
    case "text":
      return (
        <div className="space-y-4">
          {limit?.lines === 1
            ? <Field value={b.text} onChange={(text) => set({ text })} placeholder={ui.textPh} autoFocus guestName maxLength={limit.chars} />
            : <Field kind="long" value={b.text} onChange={(text) => set({ text })} placeholder={ui.textPh} autoFocus guestName maxLength={limit?.chars} bold={!limit} />}
          <Choice label={ui.alignment} value={b.align} onChange={(align) => set({ align })} options={[
            ["center", <><AlignCenter size={16} /> {ui.align.center}</>], ["left", <><AlignLeft size={16} /> {ui.align.left}</>],
          ]} />
          <Switch checked={b.italic} onChange={(italic) => set({ italic })}>{ui.italic}</Switch>
        </div>
      );
    case "signature": {
      const c = CONTENT_TEXT[lang].edit;
      return (
        <div className="space-y-2">
          <Field value={b.text} onChange={(text) => set({ text })} placeholder={ui.signature} autoFocus guestName />
          <Expand bodyClass="space-y-4 pt-2">
            <Switch checked={!!b.hand} onChange={(hand) => set({ hand })}>{c.hand}</Switch>
            <Switch checked={!!b.line} onChange={(line) => set({ line })}>{c.line}</Switch>
            <Field label={c.printed} placeholder={c.printedPh} value={b.name ?? ""} onChange={(name) => set({ name: name || undefined })} />
          </Expand>
        </div>
      );
    }
    case "video":
      return (
        <div className="space-y-4">
          <VideoSourceEditor src={b.src} poster={b.poster} onChange={(src, poster) => set({ src, poster })} />
          <Switch checked={b.autoplay} onChange={(autoplay) => set({ autoplay })}>{CONTENT_TEXT[lang].edit.autoplay}</Switch>
        </div>
      );
    case "surprise":
      return <SurpriseEditor b={b} set={set} />;
    case "image":
      return <ImageEditor b={b} set={set} />;
    case "date":
      return <DateEditor b={b} set={set} />;
    case "countdown": {
      const follow = !b.to;
      const followed = countdownTarget(card, "");
      return (
        <div className="space-y-4">
          <Choice label={ui.countdownTarget} value={follow ? "follow" : "custom"}
            onChange={(v) => set({ to: v === "follow" ? "" : followed || soon() })}
            options={[["follow", ui.followDate], ["custom", ui.customDate]]} />
          {follow
            ? !followed && <p className="text-sm text-wax">{ui.noDateBlock}</p>
            : <Field kind="datetime" label={ui.customDate} value={b.to} onChange={(to) => to && set({ to })} />}
        </div>
      );
    }
    case "place":
      return (
        <div className="space-y-4">
          <Field label={ui.placeName} value={b.name} onChange={(name) => set({ name })} autoFocus={focus !== "address"} />
          <Field label={ui.address} value={b.address} onChange={(address) => set({ address })} autoFocus={focus === "address"} />
        </div>
      );
    case "link":
      return (
        <div className="space-y-4">
          <Field kind="url" label={ui.linkUrl} value={b.href} onChange={(href) => set({ href })} autoFocus />
          <Field label={ui.linkLabel} value={b.label} onChange={(label) => set({ label })} />
          <Choice label={ui.icon} value={b.icon} onChange={(icon) => set({ icon })} options={Object.entries(ui.linkIcons) as [BlockOf<"link">["icon"], string][]} />
        </div>
      );
    case "qr":
      return (
        <div className="space-y-4">
          <Field label={ui.qrData} placeholder={ui.qrDataPh} value={b.data} onChange={(data) => set({ data })} maxLength={2048} />
          <Field label={ui.qrCaption} value={b.caption ?? ""} onChange={(caption) => set({ caption: caption || undefined })} />
        </div>
      );
    case "rsvp": {
      const kind = b.channel === "email" ? "email" : "phone";
      const icons = { whatsapp: <MessageCircle size={16} />, sms: <MessageSquare size={16} />, email: <Mail size={16} /> };
      return (
        <div className="space-y-5">
          <Field kind="date" label={ui.deadline} value={b.deadline ?? ""} onChange={(deadline) => set({ deadline: deadline || undefined })} />
          {/* answers arrive in the app; a message on top of that is the host's choice */}
          <fieldset className="space-y-3 border-t border-dashed border-ink/15 pt-4">
            <legend className="float-left mb-2 w-full text-base">{ui.editor.rsvpExtra}</legend>
            <div className="clear-both"><Choice label={ui.replyChannel} value={b.channel} onChange={(channel) => set({ channel })}
              options={RSVP_CHANNELS.map((c) => [c, <>{icons[c]} {c === "whatsapp" ? "WhatsApp" : c === "sms" ? "SMS" : ui.email}</>])} /></div>
            {/* each channel keeps its own contact, so switching never carries a value into the wrong format */}
            <Field key={b.channel} kind={kind} name={ui.rsvpTo[b.channel]} value={b.contacts[b.channel]}
              onChange={(v) => set({ contacts: { ...b.contacts, [b.channel]: v } })} placeholder={kind === "email" ? ui.names.hints.email : "+34 600 000 000"} autoFocus={focus === "contact"} />
          </fieldset>
        </div>
      );
    }
    case "reply":
      return <p className="text-lg">{REPLY_TEXT[lang].block}</p>;
    case "agenda":
      return <AgendaEditor b={b} set={set} />;
    case "dress":
      return <DressEditor b={b} set={set} />;
    case "gift":
      return (
        <div className="space-y-4">
          <Field label={ui.giftText} value={b.text} onChange={(text) => set({ text })} autoFocus />
          <Field label={ui.giftIban} value={b.iban ?? ""} onChange={(iban) => set({ iban: iban || undefined })} />
          <Field kind="url" label={ui.giftUrl} value={b.href ?? ""} onChange={(href) => set({ href: href || undefined })} />
        </div>
      );
    case "divider":
      return <Choice label={ui.dividerStyle} value={b.style} onChange={(style) => set({ style })} options={[["flourish", ui.dividers.flourish], ["stars", ui.dividers.stars], ["line", ui.dividers.line]]} />;
    case "stamp":
      return <StampEditor b={b} card={card} set={set} />;
    case "music":
      return <MusicEditor b={b} set={set} />;
  }
}

/**
 * A song by its link. A YouTube one can play only a part (a chorus): one switch, then from and to. A link shared with
 * a start (YouTube's "Start at") turns it on by itself, for 30 seconds from there. Any other link plays whole, and one
 * line says a YouTube link can play a part.
 */
function MusicEditor({ b, set }: { b: BlockOf<"music">; set: Setter<"music"> }) {
  const ui = useUI(), m = MUSIC_TEXT[useLang()];
  const clipping = b.start !== undefined || b.end !== undefined;
  const clippable = canClip(b.href);
  const setHref = (href: string) => {
    if (!canClip(href)) return set({ href, start: undefined, end: undefined });
    const at = linkStart(href);
    // another song: the part chosen was of the one before
    const same = youtubeId(href) === youtubeId(b.href);
    if (at !== null && (!clipping || !same)) set({ href, start: at, end: at + CLIP_SECONDS });
    else set(same ? { href } : { href, start: undefined, end: undefined });
  };
  const toggle = (on: boolean) => {
    const at = linkStart(b.href) ?? 0;
    set(on ? { start: at, end: at + CLIP_SECONDS } : { start: undefined, end: undefined });
  };
  // moving the start keeps the length: the same chorus, a little earlier or later
  const setStart = (start: number) => set({ start, end: start + Math.max(1, (b.end ?? 0) - (b.start ?? 0) || CLIP_SECONDS) });
  return (
    <div className="space-y-4">
      <Field kind="url" label={ui.musicUrl} value={b.href} onChange={setHref} autoFocus
        error={!!val("url", b.href) && !musicEmbed(b.href) && ui.musicUnsupported} />
      {clippable ? (
        <>
          <Switch checked={clipping} onChange={toggle}>{m.part}</Switch>
          {clipping && (
            <div className="grid grid-cols-2 gap-3">
              <ClockField label={m.from} value={b.start ?? 0} onChange={setStart} bad={m.bad} />
              <ClockField label={m.to} value={b.end} onChange={(end) => set({ end })} bad={m.bad}
                error={b.end !== undefined && b.end <= (b.start ?? 0) && m.order} />
            </div>
          )}
        </>
      ) : !!musicEmbed(b.href) && <p className="text-sm text-muted">{m.other}</p>}
    </div>
  );
}

/** A moment in a song, as minutes:seconds. What is typed stays as typed until it is a moment. */
function ClockField({ label, value, onChange, bad, error }: { label: string; value?: number; onChange: (s: number) => void; bad: string; error?: string | false }) {
  const [text, setText] = useState<string | null>(null);
  // what was typed, while it is still being typed or still says this moment; else the moment as it is now
  const typed = text === null ? undefined : readClock(text);
  const shown = text !== null && (typed === null || typed === value) ? text : value === undefined ? "" : clock(value);
  const wrong = typed === null;
  return (
    <Field label={label} value={shown} placeholder="0:45" error={(wrong && bad) || error}
      onChange={(t) => { setText(t); const s = readClock(t); if (s !== null) onChange(s); }} />
  );
}

/**
 * A day and, if it matters, a time: two plain inputs, so "just the day" needs no switch. The end is asked for
 * only when someone wants it.
 */
function DateEditor({ b, set }: { b: BlockOf<"date">; set: Setter<"date"> }) {
  const ui = useUI();
  const t = ui.editor;
  const [ending, setEnding] = useState(!!b.end);
  const day = b.start.slice(0, 10), hour = b.start.slice(11, 16);
  const endDay = b.end?.slice(0, 10) ?? "", endHour = b.end?.slice(11, 16) ?? "";
  // an hour typed before the day waits here: without a day there is no date to keep it in
  const [waiting, setWaiting] = useState("");
  const join = (d: string, h: string) => (d && h ? `${d}T${h}` : d);
  const endFor = (d: string, h: string) => (d ? join(d, hour || h ? h || hour : "") : undefined);
  const setDay = (d: string) => {
    if (d && !parseWhen(d)) return;
    const h = hour || waiting;
    // a one-day event keeps being one when the day moves
    set({ start: join(d, d ? h : ""), ...(b.end ? { end: d ? join(endDay === day ? d : endDay, endHour) : undefined } : {}) });
    setWaiting(d ? "" : h);
  };
  const setHour = (h: string) => {
    if (!day) return setWaiting(h);
    set({ start: join(day, h), ...(b.end && !h ? { end: endDay || undefined } : {}) });
  };
  const endBad = !!parseWhen(b.end) && !!parseWhen(b.start) && (hour ? whenTime(b.end) <= whenTime(b.start) : whenTime(b.end) < whenTime(b.start));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Field kind="date" label={t.day} value={day} onChange={setDay} autoFocus />
        <Field kind="time" label={t.hour} value={hour || waiting} onChange={setHour} />
      </div>
      {ending ? (
        <div className="grid grid-cols-2 gap-4">
          <Field kind="date" label={t.endDay} value={endDay} onChange={(d) => set({ end: endFor(d, endHour) })} error={endBad && ui.endBeforeStart} />
          {hour && <Field kind="time" label={t.endHour} value={b.end ? endHour : ""} onChange={(h) => set({ end: h ? join(endDay || day, h) : undefined })} />}
        </div>
      ) : (
        <SketchButton size="sm" disabled={!day} onClick={() => setEnding(true)}><Plus size={16} /> {t.addEnd}</SketchButton>
      )}
    </div>
  );
}

function AgendaEditor({ b, set }: { b: BlockOf<"agenda">; set: Setter<"agenda"> }) {
  const ui = useUI();
  const update = (i: number, patch: Partial<BlockOf<"agenda">["items"][number]>) =>
    set({ items: b.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[6.5rem_1fr_2.5rem] gap-2 text-sm text-muted">
        <span>{ui.scheduleTime}</span><span>{ui.scheduleWhat}</span>
      </div>
      {b.items.map((it, i) => (
        <div key={i} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2">
          <input className="field" type="time" value={it.time} aria-label={ui.scheduleTime} onChange={(e) => update(i, { time: e.target.value })} />
          <input className="field" value={it.what} maxLength={200} aria-label={ui.scheduleWhat}
            placeholder={ui.scheduleExamples[i % ui.scheduleExamples.length]}
            autoFocus={i === b.items.length - 1 && !it.what} onChange={(e) => update(i, { what: e.target.value })} />
          <button type="button" aria-label={ui.delete} className="grid h-10 w-10 place-items-center text-muted hover:text-wax"
            onClick={() => set({ items: b.items.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
        </div>
      ))}
      {b.items.length < 20 && (
        <SketchButton size="sm" onClick={() => set({ items: [...b.items, { time: "", what: "" }] })}><Plus size={16} /> {ui.addItem}</SketchButton>
      )}
    </div>
  );
}

/** Curated emoji sets for dress-code moodboards. */
const EMOJI_SETS: [keyof UIText["emojiSets"], string[]][] = [
  ["wear", ["👗", "👔", "🤵", "👰", "👠", "👞", "🎩", "👒", "🧣", "🕶️", "💍", "👜"]],
  ["colors", ["❤️", "🧡", "💛", "💚", "💙", "💜", "🤎", "🖤", "🤍", "🩷", "🩵", "🩶"]],
  ["nature", ["🌿", "🌸", "🌹", "🌻", "🌷", "🍂", "🌾", "🌊", "🌙", "⭐", "☀️", "❄️"]],
  ["mood", ["✨", "💎", "🕯️", "🎀", "🦢", "🕊️", "🪩", "🎉", "🥂", "🍾", "🎶", "💃"]],
];

export function EmojiPicker({ onPick }: { onPick: (e: string) => void }) {
  const ui = useUI();
  return (
    <div className="space-y-2 rounded-lg border border-ink/10 p-2.5">
      {EMOJI_SETS.map(([name, list]) => (
        <div key={name}>
          <span className="text-xs text-muted">{ui.emojiSets[name]}</span>
          <div className="grid grid-cols-6 gap-1 @md:grid-cols-12">
            {list.map((e) => (
              <button key={e} type="button" onClick={() => onPick(e)} aria-label={e}
                className="grid aspect-square place-items-center rounded-md text-2xl transition-colors hover:bg-ink/5 active:bg-ink/10">{e}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function DressEditor({ b, set }: { b: BlockOf<"dress">; set: Setter<"dress"> }) {
  const ui = useUI();
  const [busy, setBusy] = useState(false);
  /** null = closed; "new" = add an emoji; number = replace that tile's emoji */
  const [picking, setPicking] = useState<null | "new" | number>(null);
  const full = b.board.length >= 12;
  const put = (i: number, item: BoardItem) => set({ board: b.board.map((x, j) => (j === i ? item : x)) });
  const add = (item: BoardItem) => set({ board: [...b.board, item] });
  const addImage = async () => {
    setBusy(true);
    try {
      const f = await pickPhoto("gallery");
      if (f) add({ kind: "image", value: await uploadImage(f) });
    } finally {
      setBusy(false);
    }
  };
  const pick = (e: string) => {
    if (picking === "new") add({ kind: "emoji", value: e });
    else if (typeof picking === "number") put(picking, { kind: "emoji", value: e });
    setPicking(null);
  };
  return (
    <div className="space-y-4">
      <Field label={ui.dressText} value={b.text} onChange={(text) => set({ text })} autoFocus />
      {b.board.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 @md:grid-cols-6">
          {b.board.map((it, i) => (
            <li key={i} className="relative aspect-square">
              {it.kind === "color" && (
                <input type="color" value={it.value} aria-label={ui.board.color} onChange={(e) => put(i, { kind: "color", value: e.target.value })}
                  className="h-full w-full cursor-pointer appearance-none rounded-md border border-ink/15 bg-transparent p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-md [&::-webkit-color-swatch]:border-0" />
              )}
              {it.kind === "emoji" && (
                <button type="button" aria-label={`${ui.board.emoji} ${it.value}`} onClick={() => setPicking(picking === i ? null : i)}
                  className={`grid h-full w-full place-items-center rounded-md border bg-ink/[.03] text-3xl ${picking === i ? "border-violet" : "border-ink/15"}`}>
                  {it.value}
                </button>
              )}
              {it.kind === "text" && (
                <input value={it.value} maxLength={60} aria-label={ui.board.text} autoFocus={!it.value} placeholder={ui.boardWordPh}
                  onChange={(e) => put(i, { kind: "text", value: e.target.value })}
                  className="h-full w-full rounded-md border border-ink/15 bg-ink/[.03] text-center text-sm" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {it.kind === "image" && <img src={val("url", it.value) ?? ""} alt="" className="h-full w-full rounded-md object-cover" />}
              <button type="button" aria-label={ui.delete} onClick={() => { set({ board: b.board.filter((_, j) => j !== i) }); setPicking(null); }}
                className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full bg-sheet text-muted shadow ring-1 ring-ink/10 hover:text-wax">
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-2 gap-1.5">
        <SketchButton size="sm" disabled={full} onClick={() => add({ kind: "color", value: "#c9a26b" })}><Palette size={16} /> {ui.board.color}</SketchButton>
        <SketchButton size="sm" disabled={full} active={picking === "new"} onClick={() => setPicking(picking === "new" ? null : "new")}><Smile size={16} /> {ui.board.emoji}</SketchButton>
        <SketchButton size="sm" disabled={full} onClick={() => add({ kind: "text", value: "" })}><Type size={16} /> {ui.board.text}</SketchButton>
        <SketchButton size="sm" disabled={full || busy} onClick={addImage}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />} {ui.board.image}
        </SketchButton>
      </div>
      {picking !== null && <EmojiPicker onPick={pick} />}
    </div>
  );
}

const STYLES = ["storybook", "medieval", "sketch", "photo"] as const;

function ImageEditor({ b, set }: { b: BlockOf<"image">; set: Setter<"image"> }) {
  const ui = useUI();
  // the assistant may have left a description for this image (see components/assistant.tsx)
  const [prompt, setPrompt] = useState(() => { try { return sessionStorage.getItem(imagePromptKey(b.id)) ?? ""; } catch { return ""; } });
  const [style, setStyle] = useState<(typeof STYLES)[number]>("storybook");
  const [busy, setBusy] = useState<null | "ai" | "photo">(null);
  const [err, setErr] = useState<string | null>(null);

  const run = async (kind: "ai" | "photo", fn: () => Promise<string | null>) => {
    setBusy(kind);
    setErr(null);
    try {
      const src = await fn();
      if (src) set({ src, focus: undefined, zoom: undefined });
    } catch (e) {
      const why = (e as Error).message;
      setErr(why === "today" ? ui.picturesToday : why === "429" ? ui.limitReached : ui.error);
    } finally {
      setBusy(null);
    }
  };
  const [framing, setFraming] = useState(false);
  // a new photo comes held where the eye goes, and standing up if it stands up; a wide one stays as it was asked for
  const photo = (source: "camera" | "gallery") =>
    run("photo", async () => {
      const f = await pickPhoto(source);
      if (!f) return null;
      const got = await uploadPhoto(f);
      set({ src: got.src, focus: got.focus && (got.focus.x !== 50 || got.focus.y !== 50) ? got.focus : undefined, zoom: undefined,
        ...(got.w && got.h ? { shape: shapeFor(b.shape, got.w, got.h) } : {}) });
      return null;
    });
  const src = val("url", b.src);
  if (src && framing) return <Framer b={b} src={displayImageSrc(src)} set={set} onDone={() => setFraming(false)} />;

  return (
    <div className="space-y-5">
      {src && (
        <div className="flex items-center gap-3">
          {/* as the letter shows it, small: framing it opens it bigger */}
          <button type="button" onClick={() => setFraming(true)} aria-label={ui.frame} className="shrink-0 rounded-md">
            <Photo b={{ ...b, size: undefined }} src={displayImageSrc(src)} width={b.shape === "round" ? "w-16" : b.shape === "tall" ? "w-14" : "w-24"} className="ring-1 ring-ink/10" />
          </button>
          <Actions className="min-w-0 flex-1">
            <SketchButton size="sm" onClick={() => setFraming(true)}><Crop size={16} /> {ui.frame}</SketchButton>
            <SketchButton size="sm" onClick={() => set({ src: "", focus: undefined, zoom: undefined })}><Trash2 size={16} /> {ui.removeImage}</SketchButton>
          </Actions>
        </div>
      )}

      <Field kind="url" label={ui.linkUrl} value={b.src} onChange={(src) => set({ src })} />

      <Actions fill>
        <SketchButton disabled={!!busy} onClick={() => photo("camera")}><Camera size={18} /> {ui.camera}</SketchButton>
        <SketchButton disabled={!!busy} onClick={() => photo("gallery")}>
          {busy === "photo" ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />} {ui.gallery}
        </SketchButton>
      </Actions>

      <div className="space-y-3 border-t border-dashed border-ink/15 pt-4">
        <Field kind="long" name={ui.describeLabel} value={prompt} onChange={setPrompt} placeholder={ui.describe} maxLength={400} />
        {prompt.trim() && <Choice label={ui.illustrationStyle} value={style} onChange={setStyle} options={STYLES.map((s) => [s, ui.styles[s]])} />}
        <SketchButton tone="primary" className="w-full" disabled={!!busy || prompt.trim().length < 3} onClick={() => run("ai", () => imagine(prompt, style, b.shape))}>
          {busy === "ai" ? <Loader2 className="animate-spin" size={18} /> : <Wand2 size={18} />} {busy === "ai" ? ui.imagining : ui.imagine}
        </SketchButton>
      </div>

      {/* before there is a picture, the shape is what one is generated in; after, it is chosen while framing it */}
      {!src && <Choice label={ui.shape} value={b.shape} onChange={(shape) => set({ shape })} options={(["wide", "tall", "square", "round"] as const).map((v) => [v, <span key={v} className={`inline-block border-2 border-current ${{ wide: "h-4 w-7 rounded-[3px]", tall: "h-6 w-5 rounded-[3px]", square: "h-5 w-5 rounded-[3px]", round: "h-5 w-5 rounded-full" }[v]}`} />, ui.shapes[v]])} />}
      {err && <p className="text-sm text-wax" role="alert">{err}</p>}
    </div>
  );
}

/**
 * Where a video comes from: one uploaded from this device (with a still taken from it), or a YouTube or Vimeo link.
 * Once there is one, it shows with a way to take it away.
 */
function VideoSourceEditor({ src, poster, onChange }: { src: string; poster?: string; onChange: (src: string, poster?: string) => void }) {
  const lang = useLang(), ui = useUI();
  const c = CONTENT_TEXT[lang].edit;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const v = videoSource(src);
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setErr(null);
    try {
      const got = await uploadVideo(f);
      onChange(got.src, got.poster);
    } catch (e) {
      const why = (e as Error).message;
      setErr(why === "too_big" ? c.videoBig : why === "bad" ? c.videoFailed : why === "429" ? ui.limitReached : ui.error);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  if (v?.kind === "file")
    return (
      <div className="flex items-center gap-3">
        <video src={v.src} poster={val("url", poster) ?? undefined} muted playsInline preload="metadata" className="h-16 w-24 rounded-md bg-black object-cover ring-1 ring-ink/10" />
        <SketchButton size="sm" onClick={() => onChange("", undefined)}><Trash2 size={16} /> {c.removeVideo}</SketchButton>
      </div>
    );
  return (
    <div className="space-y-4">
      <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      <Actions fill>
        <SketchButton disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />} {busy ? c.uploading : c.upload}
        </SketchButton>
      </Actions>
      <Field kind="url" label={c.videoLink} placeholder="youtube.com/watch?v=…" value={src} onChange={(s) => onChange(s, undefined)}
        error={!!val("url", src) && !v && c.videoBad} />
      {err && <p className="text-sm text-wax" role="alert">{err}</p>}
    </div>
  );
}

/** What the surprise holds, chosen first, then that one thing and a line to go with it. */
function SurpriseEditor({ b, set }: { b: BlockOf<"surprise">; set: Setter<"surprise"> }) {
  const lang = useLang(), ui = useUI();
  const c = CONTENT_TEXT[lang].edit;
  const [busy, setBusy] = useState(false);
  const photo = async (source: "camera" | "gallery") => {
    setBusy(true);
    try {
      const f = await pickPhoto(source);
      if (f) set({ src: await uploadImage(f) });
    } finally {
      setBusy(false);
    }
  };
  const icon = b.icon || "gift", own = !(SURPRISE_ICONS as readonly string[]).includes(icon);
  const icons = { code: <Ticket size={16} />, link: <Link2 size={16} />, image: <ImageIcon size={16} />, video: <Clapperboard size={16} /> };
  return (
    <div className="space-y-5">
      <Choice label={c.inside} value={b.content} onChange={(content) => set({ content, ...(content === "image" || content === "video" ? { src: "", poster: undefined } : {}) })}
        options={(["code", "link", "image", "video"] as const).map((k) => [k, <>{icons[k]} {c.contents[k]}</>])} />
      {b.content === "code" && <Field label={c.code} placeholder={c.codePh} value={b.code} onChange={(code) => set({ code })} autoFocus />}
      {b.content === "link" && <Field kind="url" label={ui.linkUrl} value={b.href} onChange={(href) => set({ href })} autoFocus />}
      {b.content === "image" && (val("url", b.src) ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={val("url", b.src)!} alt="" className="h-16 w-24 rounded-md object-cover ring-1 ring-ink/10" />
          <SketchButton size="sm" onClick={() => set({ src: "" })}><Trash2 size={16} /> {ui.removeImage}</SketchButton>
        </div>
      ) : (
        <Actions fill>
          <SketchButton disabled={busy} onClick={() => photo("camera")}><Camera size={18} /> {ui.camera}</SketchButton>
          <SketchButton disabled={busy} onClick={() => photo("gallery")}>{busy ? <Loader2 className="animate-spin" size={18} /> : <ImageIcon size={18} />} {ui.gallery}</SketchButton>
        </Actions>
      ))}
      {b.content === "video" && <VideoSourceEditor src={b.src} poster={b.poster} onChange={(src, poster) => set({ src, poster })} />}
      <Field label={c.message} placeholder={c.messagePh} value={b.text} onChange={(text) => set({ text })} />
      <div className="space-y-2">
        <p className="text-sm text-muted">{c.icon}</p>
        <Choice label={c.icon} value={icon} onChange={(i) => set({ icon: i === "gift" ? undefined : i })}
          options={SURPRISE_ICONS.map((k) => [k, k === "gift" ? <Gift size={18} /> : <span className="text-lg leading-none">{k}</span>, k === "gift" ? c.giftIcon : k])} />
        <Expand start={own}>
          <Field kind="emoji" label={c.anyEmoji} placeholder="🦄" maxLength={16} value={own ? icon : ""} onChange={(v) => set({ icon: v.trim() ? [...v.trim()].slice(0, 4).join("") : undefined })} />
        </Expand>
      </div>
    </div>
  );
}
