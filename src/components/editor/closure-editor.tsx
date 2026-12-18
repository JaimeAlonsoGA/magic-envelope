"use client";

import { Eraser, ImageIcon, Loader2, PartyPopper, PencilLine, Trash2, Undo2 } from "lucide-react";
import { useEffect, useState, type PointerEvent } from "react";
import { DEFAULT } from "@/lib/closure/defaults";
import { GOLD, SILVER, closing, lookKey, type Look } from "@/lib/closure/look";
import { CLOTHS, EMOJI, EMOJIS, FINISHES, POINTS_MAX, STROKES_MAX, TEXT_MAX, ZIP_METALS, type Art, type Closure, type Emoji, type Finish, type Stroke } from "@/lib/closure/model";
import { ticketText } from "@/lib/closure/ticket";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import { CLOTH_COLORS, dressOf, FOIL_COLORS, METAL_TINT } from "@/lib/extras/dress";
import type { Pattern } from "@/lib/extras/model";
import { uploadImage } from "@/lib/image.client";
import { useUI } from "@/lib/locale";
import { isOwnImage } from "@/lib/media";
import type { Card } from "@/lib/model";
import { haptic, pickPhoto } from "@/lib/native";
import { ClosureStill, Ticket } from "../closure/still";
import { useDrawn } from "../closure/use-drawn";
import { EnvelopeBack } from "../craft";
import { Expand } from "../expand";
import { SketchButton } from "../sketch";

type Sticker = Extract<Closure, { type: "sticker" }>;
type Way = "ticket" | "emoji" | "text" | "drawing" | "photo" | "zip" | "ribbon";
type Set = (closure: Closure, key?: string) => void;
type Change = (patch: Partial<Card>, key?: string) => void;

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

/** The back of the envelope, small, as it would be: for what is seen on all of it (a zip, a ribbon, the lining). */
export function MiniBack({ card, open = false }: { card: Card; open?: boolean }) {
  const env = useDrawn(envelopeOf(card));
  return <span className="block w-full" aria-hidden><EnvelopeBack env={{ ...env, slots: {} }} open={open} /></span>;
}

function ClosureThumb({ card, closure, size }: { card: Card; closure: Closure; size?: number }) {
  if (closure.type === "zip" || closure.type === "ribbon") return <span className="grid aspect-square w-full place-items-center"><MiniBack card={{ ...card, closure, scratch: undefined, confetti: undefined }} /></span>;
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
        {c.type === "zip" || c.type === "ribbon" || c.type === "scratch" ? <span className="grid h-full place-items-center"><MiniBack card={{ ...card, confetti: undefined }} /></span>
          : c.type === "sticker" ? <Thumb look={c.look} size={96} className="scale-125" /> : c.type === "ticket" ? <svg viewBox="84 18 132 146" className="h-full w-full"><ClosureStill closure={{ type: "ticket", color: c.color, text: ticketText(card) }} /></svg>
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

const tile = (on: boolean) => `flex min-w-0 flex-col items-center rounded-xl bg-bg px-0.5 pb-1.5 pt-0.5 text-sm leading-tight ${ring(on)} ${focusRing}`;

/** Colours to pick from: the first one is the letter's own. */
function Swatches({ label, list, auto, value, pick }: { label: string; list: string[]; auto: string; value?: string; pick: (c?: string) => void }) {
  const ui = useUI(), t = ui.closure;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2.5 px-1">
      {[undefined, ...list.filter((c) => c !== auto)].map((c, i) => (
        <button key={c ?? "own"} type="button" aria-label={c ? `${label} ${i + 1}` : t.own} title={c ? undefined : t.own} aria-pressed={value === c} onClick={() => { haptic(); pick(c); }}
          className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-sheet ${ring(value === c)} ${focusRing}`} style={{ background: c ?? auto }} />
      ))}
    </div>
  );
}

/** A small heading over a row of choices. */
const Label = ({ children }: { children: string }) => <p className="px-1 font-hand text-lg text-muted">{children}</p>;

/** One row of ready-made closures, each already good. How it's made and everything else is under More. */
export function ClosureEditor({ card, set, change }: { card: Card; set: Set; change: Change }) {
  const ui = useUI(), t = ui.closure, style = cardStyle(card), dress = dressOf(card, style);
  const now = card.closure, own = DEFAULT[card.kind];
  const [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  // what each way had, so going back to one finds it as it was
  const [kept, keep] = useState<Partial<Record<Way, Closure>>>({});
  const wayOf = (c?: Closure): Way | null => (!c || c.type === "none" ? null : c.type === "ticket" || c.type === "zip" || c.type === "ribbon" ? c.type : c.art.type === "image" ? "photo" : c.art.type);
  const way = wayOf(now), sticker = now?.type === "sticker" ? now : null, zip = now?.type === "zip" ? now : null, ribbon = now?.type === "ribbon" ? now : null;

  const put = (c: Closure, key?: string) => { const w = wayOf(c); if (w) keep((k) => ({ ...k, [w]: c })); set(c, key); };
  const patch = (p: Partial<Sticker>, key?: string) => { if (sticker) put({ ...sticker, ...p }, key); };
  const art = (a: Art, key?: string) => patch({ art: a }, key);

  const photo = card.blocks.find((b) => b.type === "image" && isOwnImage(b.src));
  const start: Record<Way, Closure | null> = {
    ticket: { type: "ticket" },
    emoji: own.closure.type === "sticker" ? own.closure : { type: "sticker", art: { type: "emoji", emoji: own.pick[0] }, finish: "holo" },
    text: { type: "sticker", art: { type: "text", text: initials(card) }, finish: "metal" },
    drawing: { type: "sticker", art: { type: "drawing", strokes: DOODLE }, finish: "vinyl" },
    photo: photo?.type === "image" ? { type: "sticker", art: { type: "image", src: photo.src }, finish: "vinyl" } : null,
    zip: { type: "zip" },
    ribbon: { type: "ribbon" },
  };
  const ready = (w: Way) => (way === w ? now! : kept[w] ?? start[w]);
  const dated = card.blocks.some((b) => b.type === "date" || b.type === "place" || b.type === "countdown");
  const ways: Way[] = [...(dated || way === "ticket" ? ["ticket" as const] : []), "emoji", "text", "drawing", "photo", "zip", "ribbon"];

  /** A picture of the person's, sized like the closure's photo, and counted like any other. */
  const upload = async (what: string, done: (src: string) => void) => {
    const f = await pickPhoto("gallery");
    if (!f) return;
    setBusy(what); setErr(null);
    try { done(await uploadImage(f, 1000, true)); }
    catch (e) { setErr((e as Error).message === "429" ? ui.limitReached : ui.error); }
    finally { setBusy(null); }
  };
  const uploadSticker = () => upload("photo", (src) => put({ type: "sticker", finish: "vinyl", ...(way === "photo" ? sticker : {}), art: { type: "image", src } }));
  const pick = (w: Way) => {
    haptic();
    const c = ready(w);
    if (!c) return void uploadSticker();
    if (way !== w) put(c);
  };

  const finish = sticker?.finish;
  // a printed emoji or photo has its own colours: only what takes one offers them
  const tinted = now?.type === "ticket" || !!sticker && (finish === "metal" || finish === "wax" || sticker.art.type === "text" || sticker.art.type === "drawing");
  const color = now && now.type !== "none" ? now.color : undefined;
  const resolved = closing({ ...card, scratch: undefined }, style), mine = resolved.type === "ticket" ? resolved.color : resolved.type === "sticker" ? resolved.look.tint : GOLD;
  const plain = closing({ ...card, scratch: undefined, closure: now && now.type !== "none" ? { ...now, color: undefined } : now }, style);
  const auto = plain.type === "ticket" ? plain.color : plain.type === "sticker" ? plain.look.tint : plain.type === "zip" ? plain.tape : plain.type === "ribbon" ? plain.color : GOLD;

  // the zip's charm: the occasion's drawing, whoever signs, or a photo
  const charmWay = !zip?.charm ? "art" : zip.charm.type === "image" ? "photo" : zip.charm.type === "text" ? "text" : "art";
  const charms: { way: string; charm?: Art }[] = [{ way: "art" }, { way: "text", charm: { type: "text", text: initials(card) } }, { way: "photo", charm: zip?.charm?.type === "image" ? zip.charm : photo?.type === "image" ? { type: "image", src: photo.src } : undefined }];

  // the lining: none, the style's own, the occasion's drawings, or a photo
  const lining = card.lining, liningWay = !lining ? "plain" : "image" in lining ? "photo" : lining.pattern;
  const second: Pattern = dress.lining.pattern === "art" ? "marble" : "art";
  const linings: { way: string; set?: Card["lining"] | null }[] = [
    { way: "plain", set: null }, { way: dress.lining.pattern, set: { pattern: dress.lining.pattern } }, { way: second, set: { pattern: second } },
    { way: "photo", set: lining && "image" in lining ? lining : photo?.type === "image" ? { image: photo.src } : undefined },
  ];
  const scratch = card.scratch;

  return (
    <div className="space-y-4">
      <div role="group" aria-label={ui.seal} className="grid grid-cols-4 gap-1.5">
        {ways.map((w) => {
          const c = ready(w);
          return (
            <button key={w} type="button" aria-pressed={way === w} disabled={!!busy} onClick={() => pick(w)} className={tile(way === w)}>
              <span className="block aspect-square w-full max-w-20" aria-hidden>
                {c ? <ClosureThumb card={card} closure={c} /> : <span className="grid h-full place-items-center text-muted">{busy === "photo" ? <Loader2 size={24} className="animate-spin" /> : <ImageIcon size={26} />}</span>}
              </span>
              <span className="max-w-full truncate">{t[w]}</span>
            </button>
          );
        })}
      </div>

      {sticker?.art.type === "emoji" && <Emojis list={own.pick} value={sticker.art.emoji} pick={(emoji) => art({ type: "emoji", emoji })} />}
      {sticker?.art.type === "text" && <Letters value={sticker.art.text} set={(text) => art({ type: "text", text }, "closure:text")} />}
      {sticker?.art.type === "drawing" && <Pad strokes={sticker.art.strokes} color={mine} set={(strokes) => art({ type: "drawing", strokes })} />}
      {way === "photo" && <SketchButton disabled={!!busy} onClick={uploadSticker} className="w-full">{busy ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} {t.changePhoto}</SketchButton>}
      {zip && (
        <div role="group" aria-label={t.zip} className="grid grid-cols-3 gap-1.5">
          {charms.map((c) => {
            const look = closing({ ...card, scratch: undefined, closure: { ...zip, charm: c.charm ?? (c.way === "art" ? undefined : zip.charm) } }, style);
            const on = charmWay === c.way;
            return (
              <button key={c.way} type="button" aria-pressed={on} disabled={!!busy} className={tile(on)}
                onClick={() => { haptic(); if (c.way === "photo" && (!c.charm || on)) return void upload("charm", (src) => put({ ...zip, charm: { type: "image", src } })); put({ ...zip, charm: c.charm }); }}>
                <span className="block aspect-square w-full max-w-16" aria-hidden>
                  {c.way === "photo" && !c.charm ? <span className="grid h-full place-items-center text-muted">{busy === "charm" ? <Loader2 size={22} className="animate-spin" /> : <ImageIcon size={24} />}</span>
                    : look.type === "zip" && <Thumb look={look.charms[0]} size={120} />}
                </span>
                <span className="max-w-full truncate">{c.way === "art" ? t.emoji : c.way === "text" ? t.text : t.photo}</span>
              </button>
            );
          })}
        </div>
      )}
      {ribbon && (
        <div role="group" aria-label={t.ribbon} className="grid grid-cols-5 gap-1.5">
          {CLOTHS.map((cloth) => {
            const on = (ribbon.cloth ?? dress.ribbon.cloth) === cloth;
            return (
              <button key={cloth} type="button" aria-pressed={on} onClick={() => { haptic(); put({ ...ribbon, cloth }); }} className={tile(on)}>
                <span className="grid aspect-square w-full place-items-center" aria-hidden><MiniBack card={{ ...card, closure: { ...ribbon, cloth }, scratch: undefined, confetti: undefined }} /></span>
                <span className="max-w-full truncate">{t[cloth]}</span>
              </button>
            );
          })}
        </div>
      )}
      {err && <p role="alert" className="text-base text-wax">{err}</p>}

      <Expand bodyClass="space-y-5 pt-2" buttonClass="w-full">
        {sticker && (
          <div role="group" aria-label={t.material} className="grid grid-cols-4 gap-1.5">
            {FINISHES.map((f: Finish) => (
              <button key={f} type="button" aria-pressed={finish === f} onClick={() => { haptic(); patch({ finish: f, color: undefined }); }} className={tile(finish === f)}>
                <span className="block aspect-square w-full max-w-20" aria-hidden><ClosureThumb card={card} closure={{ ...sticker, finish: f, color: f === finish ? color : undefined }} /></span>
                <span className="max-w-full truncate">{t[f]}</span>
              </button>
            ))}
          </div>
        )}
        {zip && (
          <div role="group" aria-label={t.material} className="flex flex-wrap gap-2.5 px-1">
            {ZIP_METALS.map((m) => {
              const on = (zip.metal ?? dress.zip.metal) === m;
              return <button key={m} type="button" aria-label={`${t.metal} ${ZIP_METALS.indexOf(m) + 1}`} aria-pressed={on} onClick={() => { haptic(); put({ ...zip, metal: m }); }}
                className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-sheet ${ring(on)} ${focusRing}`} style={{ background: `linear-gradient(135deg, ${METAL_TINT[m]}, #fff8e6 55%, ${METAL_TINT[m]})` }} />;
            })}
          </div>
        )}
        {tinted && <Swatches label={t.color} list={finish === "metal" ? METALS.slice(1) : TINTS} auto={auto} value={color} pick={(c) => put({ ...now, color: c } as Closure)} />}
        {(zip || ribbon) && <Swatches label={t.color} list={CLOTH_COLORS} auto={auto} value={color} pick={(c) => put({ ...(zip ?? ribbon)!, color: c })} />}
        {sticker?.art.type === "emoji" && <Emojis list={EMOJIS.filter((e) => !own.pick.includes(e))} value={sticker.art.emoji} pick={(emoji) => art({ type: "emoji", emoji })} />}

        <Label>{t.lining}</Label>
        <div role="group" aria-label={t.lining} className="grid grid-cols-4 gap-1.5">
          {linings.map((l) => {
            const on = liningWay === l.way;
            return (
              <button key={l.way} type="button" aria-pressed={on} disabled={!!busy} className={tile(on)}
                onClick={() => { haptic(); if (l.way === "photo" && (!l.set || on)) return void upload("lining", (src) => change({ lining: { image: src } })); change({ lining: l.set ?? undefined }); }}>
                <span className="grid aspect-square w-full place-items-center" aria-hidden>
                  {l.way === "photo" && !l.set ? <span className="grid h-full place-items-center text-muted">{busy === "lining" ? <Loader2 size={22} className="animate-spin" /> : <ImageIcon size={24} />}</span>
                    : <MiniBack open card={{ ...card, lining: l.set ?? undefined, confetti: undefined }} />}
                </span>
                <span className="max-w-full truncate">{l.way === "plain" ? t.plain : l.way === "photo" ? t.photo : l.way === "art" ? t.drawing : t.pattern}</span>
              </button>
            );
          })}
        </div>

        <Label>{t.opening}</Label>
        <div role="group" aria-label={t.opening} className="grid grid-cols-2 gap-1.5">
          <button type="button" aria-pressed={!!card.confetti} onClick={() => { haptic(); change({ confetti: card.confetti ? undefined : true }); }} className={`${tile(!!card.confetti)} min-h-16 justify-center gap-1 pt-2`}>
            <PartyPopper size={24} aria-hidden /><span className="max-w-full truncate">{t.confetti}</span>
          </button>
          <button type="button" aria-pressed={!!scratch} onClick={() => { haptic(); change({ scratch: scratch ? undefined : {} }); }} className={`${tile(!!scratch)} min-h-16 justify-center gap-1 pt-2`}>
            <Eraser size={24} aria-hidden /><span className="max-w-full truncate">{t.scratch}</span>
          </button>
        </div>
        {scratch && (
          <>
            <div role="group" aria-label={t.scratch} className="grid grid-cols-3 gap-1.5">
              {(["date", "art", "photo"] as const).filter((u) => u !== "date" || dated).map((u) => {
                const cur = !scratch.under ? (dated ? "date" : "art") : typeof scratch.under === "object" ? "photo" : scratch.under, on = cur === u;
                return (
                  <button key={u} type="button" aria-pressed={on} disabled={!!busy} className={`${tile(on)} min-h-11 justify-center`}
                    onClick={() => { haptic(); if (u === "photo") return void upload("scratch", (src) => change({ scratch: { ...scratch, under: { image: src } } })); change({ scratch: { ...scratch, under: u } }); }}>
                    {busy === "scratch" && u === "photo" ? <Loader2 size={18} className="animate-spin" /> : <span className="max-w-full truncate">{u === "date" ? ui.blocks.date : u === "art" ? t.drawing : t.photo}</span>}
                  </button>
                );
              })}
            </div>
            <Swatches label={t.color} list={FOIL_COLORS} auto={dress.foil} value={scratch.color} pick={(c) => change({ scratch: { ...scratch, color: c } })} />
          </>
        )}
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
