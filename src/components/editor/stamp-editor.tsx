"use client";

import { CalendarDays, ImageIcon, Loader2, PencilLine, StickyNote, Stamp as StampMark } from "lucide-react";
import { useState } from "react";
import type { Stroke } from "@/lib/closure/model";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import { dressOf, facts } from "@/lib/extras/dress";
import { uploadImage } from "@/lib/image.client";
import { useUI } from "@/lib/locale";
import { STAMP_IDS } from "@/lib/mail";
import { POSTMARK_MAX, type Card, type StampBlock } from "@/lib/model";
import { haptic, pickPhoto } from "@/lib/native";
import { Stamp, useMade } from "../craft";
import { Expand } from "../expand";
import { SketchButton } from "../sketch";
import { DOODLE, Pad } from "./pad";
import { useSpare } from "./spare";

const focusRing = "focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";
const tile = (on: boolean) => `grid min-w-0 place-items-center rounded-xl bg-bg p-1 ${on ? "ring-2 ring-violet" : "ring-1 ring-ink/12 hover:ring-ink/40"} ${focusRing}`;
const toggle = `flex min-h-11 items-center gap-2 rounded-xl px-3 text-base ring-1 ring-ink/12 hover:ring-ink/40 aria-pressed:bg-violet-soft/50 aria-pressed:ring-2 aria-pressed:ring-violet ${focusRing}`;

/** The stamp as it would be, without its postmark, drawn here. */
function Drawn({ card, b }: { card: Card; b: StampBlock }) {
  const slot = envelopeOf({ ...card, envelope: { blocks: { ...card.envelope?.blocks, "front-tr": b } } }).slots["front-tr"];
  const face = slot?.kind === "stamp" ? slot.face : undefined;
  const src = useMade(JSON.stringify(face ?? null), face ? () => import("../extras/stamp").then((m) => m.stampPicture(face)) : null);
  // eslint-disable-next-line @next/next/no-img-element -- a data URL
  return src ? <img src={src} alt="" className="h-full w-auto" /> : <span className="block h-full" />;
}

type Way = "art" | "photo" | "drawing" | "classic";
const wayOf = (b: StampBlock): Way => (b.image ? "photo" : b.drawing ? "drawing" : b.art ? "art" : "classic");

/**
 * Every stamp in one picker: the occasion's own, a photo, one drawn by hand, and the classic ones. What is pressed
 * over it (the postmark) and whether it stays on the open letter are under More.
 */
export function StampEditor({ b, card, set }: { b: StampBlock; card: Card; set: (patch: Partial<StampBlock>) => void }) {
  const ui = useUI(), t = ui.closure;
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const [photo, keepPhoto] = useSpare<string>("stamp:photo"), [drawing, keepDrawing] = useSpare<Stroke[]>("stamp:drawing");
  const way = wayOf(b), own = way !== "classic";
  const ink = dressOf(card, cardStyle(card)).stamp.ink, f = facts(card);
  // a stamp chosen where there was none says how it is postmarked and kept; one from before that keeps its own look
  const fresh = !b.stamp && !b.art && !b.image && !b.drawing && b.postmark === undefined ? { postmark: false as const, keep: false } : {};
  const pick = (patch: Partial<StampBlock>) => {
    haptic();
    if (b.image) keepPhoto(b.image);
    if (b.drawing) keepDrawing(b.drawing);
    set({ art: undefined, image: undefined, drawing: undefined, ...fresh, ...patch });
  };
  const upload = async () => {
    const file = await pickPhoto("gallery");
    if (!file) return;
    setBusy(true); setErr(null);
    try { const src = await uploadImage(file, 1000, true); keepPhoto(src); pick({ image: src }); }
    catch (e) { setErr((e as Error).message === "429" ? ui.limitReached : ui.error); }
    finally { setBusy(false); }
  };
  const draw = (strokes: Stroke[]) => { keepDrawing(strokes); set({ drawing: strokes }); };

  // what each own stamp would be, so its tile shows it before it's picked
  const mine = { photo: b.image ?? photo, drawing: b.drawing ?? drawing };
  const on = (w: Way, id?: string) => way === w && (w !== "classic" || b.stamp === id);
  const pm = b.postmark === undefined ? {} : b.postmark; // from before: it had one
  const town = f.city || f.sign;

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={ui.stamp} className="grid grid-cols-5 gap-1.5 @md:grid-cols-6">
        <button type="button" role="radio" aria-checked={on("art")} aria-label={ui.kinds[card.kind]} title={ui.kinds[card.kind]} onClick={() => pick({ art: true })} className={`${tile(on("art"))} h-20`}>
          <Drawn card={card} b={{ ...b, art: true, image: undefined, drawing: undefined }} />
        </button>
        <button type="button" role="radio" aria-checked={on("photo")} aria-label={t.photo} title={t.photo} disabled={busy}
          onClick={() => (mine.photo && !on("photo") ? pick({ image: mine.photo }) : void upload())} className={`${tile(on("photo"))} h-20`}>
          {mine.photo && !busy ? <Drawn card={card} b={{ ...b, image: mine.photo }} />
            : <span className="flex flex-col items-center gap-0.5 text-sm text-muted">{busy ? <Loader2 size={22} className="animate-spin" /> : <ImageIcon size={22} />}<span className="max-w-full truncate">{t.photo}</span></span>}
        </button>
        <button type="button" role="radio" aria-checked={on("drawing")} aria-label={t.draw} title={t.draw}
          onClick={() => !on("drawing") && pick({ drawing: mine.drawing ?? DOODLE })} className={`${tile(on("drawing"))} h-20`}>
          {mine.drawing ? <Drawn card={card} b={{ ...b, image: undefined, drawing: mine.drawing }} />
            : <span className="flex flex-col items-center gap-0.5 text-sm text-muted"><PencilLine size={22} /><span className="max-w-full truncate">{t.draw}</span></span>}
        </button>
        {STAMP_IDS.map((id) => (
          <button key={id} type="button" role="radio" aria-checked={on("classic", id)} aria-label={ui.names.stamps[id]} title={ui.names.stamps[id]}
            onClick={() => pick({ stamp: id })} className={`${tile(on("classic", id))} h-20`}>
            <Stamp id={id} className="h-[88%] w-auto" />
          </button>
        ))}
      </div>
      {way === "photo" && <SketchButton disabled={busy} onClick={() => void upload()} className="w-full">{busy ? <Loader2 size={18} className="animate-spin" /> : <ImageIcon size={18} />} {t.changePhoto}</SketchButton>}
      {way === "drawing" && <Pad strokes={b.drawing!} color={ink} set={(s) => draw(s)} />}
      {err && <p role="alert" className="text-base text-wax">{err}</p>}

      <Expand bodyClass="space-y-2 pt-2" buttonClass="w-full">
        <button type="button" aria-pressed={!!pm} onClick={() => { haptic(); set({ postmark: pm ? false : {} }); }} className={`${toggle} w-full`}>
          <StampMark size={18} aria-hidden /> {t.postmark}
        </button>
        {pm && (
          <div className="flex gap-2">
            <Words value={pm.text} auto={town} set={(text) => set({ postmark: { ...pm, text } })} />
            <button type="button" aria-pressed={pm.date !== false} onClick={() => { haptic(); set({ postmark: { ...pm, date: pm.date === false ? undefined : false } }); }} className={`${toggle} h-12 shrink-0`}>
              <CalendarDays size={18} aria-hidden /> {t.date}
            </button>
          </div>
        )}
        {own && (
          <button type="button" aria-pressed={b.keep ?? true} onClick={() => { haptic(); set({ keep: !(b.keep ?? true) }); }} className={`${toggle} w-full`}>
            <StickyNote size={18} aria-hidden /> {t.keep}
          </button>
        )}
      </Expand>
    </div>
  );
}

/** What the postmark says round its ring. Empty: the letter's own town. */
function Words({ value, auto, set }: { value?: string; auto: string; set: (text: string | undefined) => void }) {
  const ui = useUI();
  return (
    <input value={value ?? ""} placeholder={auto || "★"} aria-label={ui.closure.postmarkText} autoComplete="off" maxLength={POSTMARK_MAX}
      onChange={(e) => set(e.target.value.trim() ? e.target.value : undefined)}
      className="h-12 w-full min-w-0 rounded-xl border-2 border-ink/15 bg-transparent px-3 text-center text-lg outline-none focus:border-violet" />
  );
}
