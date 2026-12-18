"use client";

import { ImageIcon, Loader2 } from "lucide-react";
import { useState } from "react";
import { envelopeOf } from "@/lib/envelope";
import { uploadImage } from "@/lib/image.client";
import { useUI } from "@/lib/locale";
import { STAMP_IDS } from "@/lib/mail";
import type { BlockOf, Card } from "@/lib/model";
import { haptic, pickPhoto } from "@/lib/native";
import { Stamp, useMade } from "../craft";
import type { Face } from "../extras/stamp";
import { Expand } from "../expand";

type StampBlock = BlockOf<"stamp">;
const ring = (on: boolean) => (on ? "ring-2 ring-violet" : "ring-1 ring-ink/12 hover:ring-ink/40");
const focusRing = "focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet";

/** The stamp as it would be, drawn here. */
function Drawn({ card, b }: { card: Card; b: StampBlock }) {
  const slot = envelopeOf({ ...card, envelope: { blocks: { ...card.envelope?.blocks, "front-tr": b } } }).slots["front-tr"];
  const it = slot?.kind === "stamp" && slot.face && slot.postal ? { face: slot.face as Face, postal: slot.postal } : null;
  const src = useMade(JSON.stringify(it), it ? () => import("../extras/stamp").then((m) => m.stampPicture(it.face, it.postal)) : null);
  // eslint-disable-next-line @next/next/no-img-element -- a data URL
  return src ? <img src={src} alt="" className="mx-auto h-20 w-auto" /> : <span className="block h-20" />;
}

/** The stamp: the occasion's drawing or a photo, postmarked by themselves. The classic ones are under More. */
export function StampEditor({ b, card, set }: { b: StampBlock; card: Card; set: (patch: Partial<StampBlock>) => void }) {
  const ui = useUI(), t = ui.closure;
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const way = b.image ? "photo" : b.art ? "art" : "classic";
  const upload = async () => {
    const f = await pickPhoto("gallery");
    if (!f) return;
    setBusy(true); setErr(null);
    try { set({ image: await uploadImage(f, 1000, true), art: undefined }); }
    catch (e) { setErr((e as Error).message === "429" ? ui.limitReached : ui.error); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div role="group" aria-label={ui.stamp} className="grid grid-cols-2 gap-1.5">
        <button type="button" aria-pressed={way === "art"} onClick={() => { haptic(); set({ art: true, image: undefined }); }} className={`flex flex-col items-center gap-1 rounded-xl bg-bg p-2 text-sm ${ring(way === "art")} ${focusRing}`}>
          <Drawn card={card} b={{ ...b, art: true, image: undefined }} /><span>{t.drawing}</span>
        </button>
        <button type="button" aria-pressed={way === "photo"} disabled={busy} onClick={() => { haptic(); void upload(); }} className={`flex flex-col items-center gap-1 rounded-xl bg-bg p-2 text-sm ${ring(way === "photo")} ${focusRing}`}>
          {b.image ? <Drawn card={card} b={b} /> : <span className="grid h-20 place-items-center text-muted">{busy ? <Loader2 size={24} className="animate-spin" /> : <ImageIcon size={28} />}</span>}
          <span>{t.photo}</span>
        </button>
      </div>
      {err && <p role="alert" className="text-base text-wax">{err}</p>}
      <Expand bodyClass="pt-2" buttonClass="w-full" start={way === "classic"}>
        <div className="grid grid-cols-5 gap-2 @md:grid-cols-7" role="radiogroup" aria-label={t.classic}>
          {STAMP_IDS.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={way === "classic" && b.stamp === id} aria-label={ui.names.stamps[id]} title={ui.names.stamps[id]} onClick={() => set({ stamp: id, art: undefined, image: undefined })}
              className={`rounded-md p-1 transition ${way === "classic" && b.stamp === id ? "bg-violet-soft/50 ring-2 ring-violet" : "hover:bg-ink/5"}`}>
              <Stamp id={id} className="mx-auto h-14 w-auto" />
            </button>
          ))}
        </div>
      </Expand>
    </div>
  );
}
