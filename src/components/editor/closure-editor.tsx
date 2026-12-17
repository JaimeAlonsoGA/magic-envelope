"use client";

import { ImageIcon, Loader2, PencilLine, Trash2, Undo2 } from "lucide-react";
import { useEffect, useState, type PointerEvent } from "react";
import { DEFAULT } from "@/lib/closure/defaults";
import { GOLD, SILVER, closing, lookKey, type Look } from "@/lib/closure/look";
import { EMOJI, EMOJIS, FINISHES, POINTS_MAX, STROKES_MAX, TEXT_MAX, type Art, type Closure, type Emoji, type Finish, type Stroke } from "@/lib/closure/model";
import { ticketText } from "@/lib/closure/ticket";
import { cardStyle } from "@/lib/envelope";
import { uploadImage } from "@/lib/image.client";
import { useUI } from "@/lib/locale";
import { isOwnImage } from "@/lib/media";
import type { Card } from "@/lib/model";
import { haptic, pickPhoto } from "@/lib/native";
import { ClosureStill, Ticket } from "../closure/still";
import { Expand } from "../expand";
import { SketchButton } from "../sketch";

type Sticker = Extract<Closure, { type: "sticker" }>;
type Way = "ticket" | "emoji" | "text" | "drawing" | "photo";
type Set = (closure: Closure, key?: string) => void;

const ring = (on: boolean) => (on ? "ring-2 ring-violet" : "ring-1 ring-ink/12 hover:ring-ink/40");
const focusRing = "focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";
const METALS = [GOLD, SILVER, "#c98a6b"];
const TINTS = ["#a3172b", "#d8452e", "#e08a1e", "#2f7d4f", "#1f6f8b", "#2f4fb5", "#7c3aed", "#e0569b", "#26262b"];

/** A heart with a face, so a drawing never starts blank: the first line drawn takes its place. */
const DOODLE: Stroke[] = [
  Array.from({ length: 33 }, (_, i) => { const t = (i / 32) * Math.PI * 2; return [+(0.5 + 0.416 * Math.sin(t) ** 3).toFixed(3), +(0.47 - 0.026 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))).toFixed(3)]; }),
  [[0.38, 0.38], [0.38, 0.45]], [[0.62, 0.38], [0.62, 0.45]], Array.from({ length: 9 }, (_, i) => [+(0.38 + i * 0.03).toFixed(3), +(0.56 + 0.07 * Math.sin((i / 8) * Math.PI)).toFixed(3)]),
];

/** Who signs, in one to three capitals: "Marta y Luis" → ML. A farewell ("Con cariño") isn't a name: a heart. */
function initials(card: Card) {
  const sign = card.blocks.find((b) => b.type === "signature")?.text.trim().split(/[,\n]/).pop() ?? "";
  const words = (sign.match(/\p{L}[\p{L}\p{M}'’]*/gu) ?? []).filter((w) => !/^(y|e|i|and|et|und|de|del|la|von|van|da|do|di)$/.test(w));
  return words.length && words.every((w) => /^\p{Lu}/u.test(w)) ? words.slice(-3).map((w) => [...w][0]).join("") : "♥";
}

/** A look as a picture. Small ones are drawn small, so a row of them is ready at once. */
function Thumb({ look, size = 168, className = "" }: { look: Look; size?: number; className?: string }) {
  const [made, setMade] = useState<string | null>(null), key = lookKey(look);
  useEffect(() => {
    let live = true;
    import("@/lib/closure/raster.client").then((m) => m.drawn(look, size)).then((src) => live && setMade(src), () => {});
    return () => { live = false; };
  }, [key, size]); // eslint-disable-line react-hooks/exhaustive-deps -- the key is the look
  // eslint-disable-next-line @next/next/no-img-element -- a data URL
  return <span className={`block aspect-square ${className}`}>{made && <img src={made} alt="" className="h-full w-full" />}</span>;
}

function ClosureThumb({ card, closure, size }: { card: Card; closure: Closure; size?: number }) {
  const c = closing({ ...card, closure }, cardStyle(card));
  if (c.type === "ticket") return <svg viewBox="84 18 132 146" className="block aspect-square w-full" aria-hidden><Ticket view={{ ...ticketText(card), color: c.color }} /></svg>;
  return c.type === "sticker" ? <Thumb look={c.look} size={size} /> : null;
}

/** What closes the envelope, beside it, whichever side shows: one tap turns it over and changes it. */
export function ClosureButton({ card, on, onClick }: { card: Card; on: boolean; onClick: () => void }) {
  const ui = useUI(), c = closing(card, cardStyle(card));
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-base text-muted hover:text-ink ${focusRing}`}>
      <span className="block h-8 w-8 shrink-0" aria-hidden>
        {c.type === "sticker" ? <Thumb look={c.look} size={96} className="scale-125" /> : c.type === "ticket" ? <svg viewBox="84 18 132 146" className="h-full w-full"><ClosureStill closure={{ type: "ticket", color: c.color, text: ticketText(card) }} /></svg>
          : <span className="block h-full w-full rounded-full border-2 border-dashed border-ink/30" />}
      </span>
      {ui.seal}
    </button>
  );
}

/** Draw with a finger or a mouse: every line is already the sticker. */
function Pad({ strokes, color, set }: { strokes: Stroke[]; color: string; set: (s: Stroke[]) => void }) {
  const ui = useUI();
  const [line, setLine] = useState<Stroke | null>(null);
  const mine = strokes === DOODLE || JSON.stringify(strokes) === JSON.stringify(DOODLE) ? [] : strokes;
  const full = mine.length >= STROKES_MAX || mine.flat().length >= POINTS_MAX - 60;
  const at = (e: PointerEvent<SVGSVGElement>): Stroke[number] => {
    const r = e.currentTarget.getBoundingClientRect(), k = (v: number) => +Math.min(1, Math.max(0, v)).toFixed(3);
    return [k((e.clientX - r.left) / r.width), k((e.clientY - r.top) / r.height)];
  };
  const end = () => { if (line) { setLine(null); set([...mine, line]); } };
  return (
    <div className="flex items-end justify-center gap-1">
      <svg viewBox="0 0 1 1" role="img" aria-label={ui.closure.drawHere} className="h-44 w-44 cursor-crosshair touch-none select-none rounded-xl border-2 border-dashed border-ink/25 bg-bg"
        onPointerDown={(e) => { if (full || e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setLine([at(e)]); }}
        onPointerMove={(e) => {
          const p = at(e);
          setLine((s) => (s && s.length < 60 && Math.hypot(p[0] - s[s.length - 1][0], p[1] - s[s.length - 1][1]) > 0.018 ? [...s, p] : s));
        }} onPointerUp={end} onPointerCancel={end}>
        {(line ? [...mine, line] : mine.length ? mine : strokes).map((s, i) => (
          <path key={i} d={`M${s.map((p) => p.join(" ")).join("L")}${s.length < 2 ? "h.001" : ""}`} fill="none" stroke={color} strokeOpacity={line || mine.length ? 1 : 0.25} strokeWidth=".075" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <button type="button" aria-label={ui.undo} title={ui.undo} disabled={!mine.length} onClick={() => set(mine.length > 1 ? mine.slice(0, -1) : DOODLE)} className={`grid h-11 w-11 place-items-center rounded-lg hover:bg-ink/5 disabled:opacity-30 ${focusRing}`}><Undo2 size={18} /></button>
      <button type="button" aria-label={ui.closure.clear} title={ui.closure.clear} disabled={!mine.length} onClick={() => set(DOODLE)} className={`grid h-11 w-11 place-items-center rounded-lg text-wax hover:bg-ink/5 disabled:opacity-30 ${focusRing}`}><Trash2 size={18} /></button>
    </div>
  );
}

function Emojis({ list, value, pick }: { list: readonly Emoji[]; value?: Emoji; pick: (e: Emoji) => void }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(2.9rem,1fr))] gap-1">
      {list.map((e) => (
        <button key={e} type="button" aria-label={e} aria-pressed={value === e} onClick={() => { haptic(); pick(e); }}
          className={`grid aspect-square place-items-center rounded-lg p-1.5 ${value === e ? "bg-violet-soft" : "hover:bg-ink/5"} ${focusRing}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 5 kB each */}
          <img src={`/closure/${EMOJI[e]}.webp`} alt="" loading="lazy" className="h-full max-h-9 w-auto" />
        </button>
      ))}
    </div>
  );
}

/** One row of ready-made closures, each already good. How it's made and everything else is under More. */
export function ClosureEditor({ card, set }: { card: Card; set: Set }) {
  const ui = useUI(), t = ui.closure, style = cardStyle(card);
  const now = card.closure, own = DEFAULT[card.kind];
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  // what each way had, so going back to one finds it as it was
  const [kept, keep] = useState<Partial<Record<Way, Closure>>>({});
  const wayOf = (c?: Closure): Way | null => (!c || c.type === "none" ? null : c.type === "ticket" ? "ticket" : c.art.type === "image" ? "photo" : c.art.type);
  const way = wayOf(now), sticker = now?.type === "sticker" ? now : null;

  const put = (c: Closure, key?: string) => { const w = wayOf(c); if (w) keep((k) => ({ ...k, [w]: c })); set(c, key); };
  const change = (patch: Partial<Sticker>, key?: string) => { if (sticker) put({ ...sticker, ...patch }, key); };
  const art = (a: Art, key?: string) => change({ art: a }, key);

  const photo = card.blocks.find((b) => b.type === "image" && isOwnImage(b.src));
  const start: Record<Way, Closure | null> = {
    ticket: { type: "ticket" },
    emoji: own.closure.type === "sticker" ? own.closure : { type: "sticker", art: { type: "emoji", emoji: own.pick[0] }, finish: "holo" },
    text: { type: "sticker", art: { type: "text", text: initials(card) }, finish: "metal" },
    drawing: { type: "sticker", art: { type: "drawing", strokes: DOODLE }, finish: "vinyl" },
    photo: photo?.type === "image" ? { type: "sticker", art: { type: "image", src: photo.src }, finish: "vinyl" } : null,
  };
  const ready = (w: Way) => (way === w ? now! : kept[w] ?? start[w]);
  const dated = card.blocks.some((b) => b.type === "date" || b.type === "place" || b.type === "countdown");
  const ways: Way[] = [...(dated || way === "ticket" ? ["ticket" as const] : []), "emoji", "text", "drawing", "photo"];

  const upload = async () => {
    const f = await pickPhoto("gallery");
    if (!f) return;
    setBusy(true); setErr(null);
    try { put({ type: "sticker", finish: "vinyl", ...(way === "photo" ? sticker : {}), art: { type: "image", src: await uploadImage(f, 1000, true) } }); }
    catch (e) { setErr((e as Error).message === "429" ? ui.limitReached : ui.error); }
    finally { setBusy(false); }
  };
  const pick = (w: Way) => {
    haptic();
    const c = ready(w);
    if (!c) return void upload();
    if (way !== w) put(c);
  };

  const finish = sticker?.finish;
  // a printed emoji or photo has its own colours: only what takes one offers them
  const tinted = now?.type === "ticket" || !!sticker && (finish === "metal" || finish === "wax" || sticker.art.type === "text" || sticker.art.type === "drawing");
  const color = now && now.type !== "none" ? now.color : undefined;
  const resolved = closing(card, style), mine = resolved.type === "ticket" ? resolved.color : resolved.type === "sticker" ? resolved.look.tint : GOLD;
  const plain = closing({ ...card, closure: now && now.type !== "none" ? { ...now, color: undefined } : now }, style);
  const auto = plain.type === "ticket" ? plain.color : plain.type === "sticker" ? plain.look.tint : GOLD;

  return (
    <div className="space-y-4">
      <div role="group" aria-label={ui.seal} className="grid auto-cols-fr grid-flow-col gap-1.5">
        {ways.map((w) => {
          const c = ready(w);
          return (
            <button key={w} type="button" aria-pressed={way === w} disabled={busy} onClick={() => pick(w)} className={`flex min-w-0 flex-col items-center rounded-xl bg-bg px-0.5 pb-1.5 pt-0.5 text-sm leading-tight ${ring(way === w)} ${focusRing}`}>
              <span className="block aspect-square w-full max-w-20" aria-hidden>
                {c ? <ClosureThumb card={card} closure={c} /> : <span className="grid h-full place-items-center text-muted">{busy ? <Loader2 size={24} className="animate-spin" /> : <ImageIcon size={26} />}</span>}
              </span>
              <span className="max-w-full truncate">{t[w]}</span>
            </button>
          );
        })}
      </div>

      {sticker?.art.type === "emoji" && <Emojis list={own.pick} value={sticker.art.emoji} pick={(emoji) => art({ type: "emoji", emoji })} />}
      {sticker?.art.type === "text" && <Letters value={sticker.art.text} set={(text) => art({ type: "text", text }, "closure:text")} />}
      {sticker?.art.type === "drawing" && <Pad strokes={sticker.art.strokes} color={mine} set={(strokes) => art({ type: "drawing", strokes })} />}
      {way === "photo" && <SketchButton disabled={busy} onClick={upload} className="w-full">{busy ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} {t.changePhoto}</SketchButton>}
      {err && <p role="alert" className="text-base text-wax">{err}</p>}

      <Expand bodyClass="space-y-5 pt-2" buttonClass="w-full">
        {sticker && (
          <div role="group" aria-label={t.material} className="grid grid-cols-4 gap-1.5">
            {FINISHES.map((f: Finish) => (
              <button key={f} type="button" aria-pressed={finish === f} onClick={() => { haptic(); change({ finish: f, color: undefined }); }} className={`flex min-w-0 flex-col items-center rounded-xl bg-bg px-0.5 pb-1.5 pt-0.5 text-sm leading-tight ${ring(finish === f)} ${focusRing}`}>
                <span className="block aspect-square w-full max-w-20" aria-hidden><ClosureThumb card={card} closure={{ ...sticker, finish: f, color: f === finish ? color : undefined }} /></span>
                <span className="max-w-full truncate">{t[f]}</span>
              </button>
            ))}
          </div>
        )}
        {tinted && (
          <div role="group" aria-label={t.color} className="flex flex-wrap gap-2.5 px-1">
            {[undefined, ...(finish === "metal" ? METALS.slice(1) : TINTS)].map((c, i) => (
              <button key={c ?? "own"} type="button" aria-label={c ? `${t.color} ${i + 1}` : t.own} title={c ? undefined : t.own} aria-pressed={color === c} onClick={() => { haptic(); put({ ...now, color: c } as Closure); }}
                className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-sheet ${ring(color === c)} ${focusRing}`} style={{ background: c ?? auto }} />
            ))}
          </div>
        )}
        {sticker?.art.type === "emoji" && <Emojis list={EMOJIS.filter((e) => !own.pick.includes(e))} value={sticker.art.emoji} pick={(emoji) => art({ type: "emoji", emoji })} />}
        <button type="button" aria-pressed={now?.type === "none" || (!now && !card.seal)} onClick={() => { haptic(); set({ type: "none" }); }} className={`flex min-h-11 w-full items-center rounded-md px-1 text-base text-muted hover:text-ink aria-pressed:text-violet ${focusRing}`}>{t.none}</button>
      </Expand>
    </div>
  );
}

/** Kept here while it's being typed: an empty field leaves the sticker as it was. */
function Letters({ value, set }: { value: string; set: (text: string) => void }) {
  const ui = useUI();
  const [text, setText] = useState(value), [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); if (value !== text.trim()) setText(value); } // undone, or changed elsewhere
  return (
    <label className="flex items-center gap-2 rounded-xl border-2 border-ink/15 px-3 focus-within:border-violet">
      <PencilLine size={18} aria-hidden className="text-muted" />
      <input value={text} aria-label={ui.closure.text} autoComplete="off" onChange={(e) => { const next = [...e.target.value].slice(0, TEXT_MAX).join(""); setText(next); if (next.trim()) set(next.trim()); }}
        className="min-h-12 w-full min-w-0 bg-transparent text-center text-xl outline-none" />
    </label>
  );
}
