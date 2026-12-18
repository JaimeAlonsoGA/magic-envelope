"use client";

import { Trash2 } from "lucide-react";
import { BLOCK_ICON, isEmpty, newBlock } from "@/lib/blocks";
import { envelopeOf } from "@/lib/envelope";
import { useUI } from "@/lib/locale";
import { SLOT_LIMIT, envelopeBlocks, slotText } from "@/lib/mail";
import { ENV_SLOTS, SLOT_TYPE, type Block, type Card, type EnvSlot } from "@/lib/model";
import { usePicture } from "../closure/still";
import { EnvelopeFlip, SLOT_BOX, TITLE_SIZE, type EnvModel } from "../craft";
import { Placeholder, selectableClass, selectableStyle } from "../selectable";
import { BlockEditor } from "./block-editor";
import { ClosureEditor } from "./closure-editor";

export type EnvTarget = EnvSlot | "seal";


/**
 * Tap targets over the envelope, placed with the same boxes it's drawn with. They behave like the
 * letter's blocks: a blank slot keeps its placeholder (the block's icon and name) in the ink of the paper.
 */
function Targets({ slots, card, env, selected, onSelect }: { slots: EnvSlot[]; card: Card; env: EnvModel; selected: EnvTarget | null; onSelect: (t: EnvTarget) => void }) {
  const ui = useUI();
  const blocks = envelopeBlocks(card);
  return (
    <>
      {slots.map((slot) => {
        const b = blocks[slot];
        return (
          <button key={slot} type="button" aria-label={`${ui.blocks[b.type]} · ${ui.names.slots[slot]}`} title={ui.names.slots[slot]} onClick={() => onSelect(slot)}
            className={`absolute z-10 ${selectableClass(selected === slot)}`} style={{ ...SLOT_BOX[slot], ...selectableStyle(selected === slot) }}>
            {isEmpty(b, card) && <Placeholder icon={BLOCK_ICON[b.type]} label={ui.names.slots[slot]} color={env.ink} compact />}
          </button>
        );
      })}
    </>
  );
}

/** Who it's for, written straight onto the paper in the envelope's own hand. A guest's link puts their name here. */
function Recipient({ card, env, on, onSelect, onWrite }: { card: Card; env: EnvModel; on: boolean; onSelect: () => void; onWrite: (recipient: string) => void }) {
  const ui = useUI();
  const b = envelopeBlocks(card)["front-center"];
  return (
    <div className="absolute z-10 flex items-center" style={SLOT_BOX["front-center"]}>
      <input data-inline aria-label={ui.names.slots["front-center"]} title={ui.names.slots["front-center"]} placeholder={ui.names.slots["front-center"]}
        value={card.recipient ?? slotText(card, "front-center") ?? ""} maxLength={SLOT_LIMIT["front-center"].chars} autoFocus={on} autoComplete="off" enterKeyHint="done"
        onFocus={onSelect} onChange={(e) => onWrite(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className={`h-full w-full text-ellipsis text-center leading-tight placeholder:text-current placeholder:opacity-60 ${selectableClass(on)} !cursor-text`}
        style={{ fontFamily: env.hand, color: env.ink, fontSize: TITLE_SIZE[b.type === "heading" ? b.size : "md"], ...selectableStyle(on) }} />
    </div>
  );
}

/** The envelope canvas: one face at a time (the toolbar turns it over), tap-to-edit slots and what closes it. */
export function EnvelopeCanvas({ card, guestName, side, selected, onSelect, onWrite }: {
  card: Card; guestName?: string; side: "front" | "back"; selected: EnvTarget | null; onSelect: (t: EnvTarget) => void;
  /** Writing who it's for. Without it (inviting), the envelope shows the guest's name. */
  onWrite?: (recipient: string) => void;
}) {
  const ui = useUI();
  const plain = envelopeOf(card, onWrite ? undefined : guestName), src = usePicture(plain.closure);
  const drawn = plain.closure.type === "sticker" ? { ...plain, closure: { ...plain.closure, src } } : plain;
  const { "front-center": line, ...others } = drawn.slots;
  const env = onWrite && line ? { ...drawn, slots: others } : drawn; // its line is the one being written
  return (
    <div className="mx-auto w-full max-w-[48rem] space-y-4">
      <EnvelopeFlip
        env={env}
        side={side}
        className="[filter:drop-shadow(0_10px_18px_rgb(0_0_0/.16))]"
        overlay={{
          front: (
            <>
              <Targets slots={onWrite ? ["front-tl", "front-tr", "front-bl"] : ["front-tl", "front-tr", "front-center", "front-bl"]} card={card} env={env} selected={selected} onSelect={onSelect} />
              {onWrite && <Recipient card={card} env={env} on={selected === "front-center"} onSelect={() => onSelect("front-center")} onWrite={onWrite} />}
            </>
          ),
          back: (
            <>
              <Targets slots={["back-center"]} card={card} env={env} selected={selected} onSelect={onSelect} />
              <button type="button" aria-label={ui.seal} title={ui.seal} onClick={() => onSelect("seal")}
                className={`absolute z-10 ${env.closure.type === "ticket" ? "left-[34%] top-[10%] h-[72%] w-[32%]" : "left-[35%] top-[32%] h-[45%] w-[30%] !rounded-full"} ${selectableClass(selected === "seal")}`}
                style={selectableStyle(selected === "seal")}>
                {env.closure.type === "none" && <span className="grid h-full w-full place-items-center rounded-full border border-dashed font-hand text-xs" style={{ borderColor: env.ink, color: env.ink }}>{ui.seal}</span>}
              </button>
            </>
          ),
        }}
      />
    </div>
  );
}

/** Sheet content for a selected slot (or what closes it): the same header and block editor as on the letter. */
export function EnvelopeTargetEditor({ target, card, setCard }: { target: EnvTarget; card: Card; setCard: (p: Partial<Card>, key?: string) => void }) {
  const ui = useUI();
  if (target === "seal") {
    return (
      <>
        <p className="mb-3 font-hand text-lg text-muted [[role=dialog]_&]:hidden">{ui.seal}</p>
        <ClosureEditor card={card} set={(closure, key = "") => setCard({ closure }, key)} />
      </>
    );
  }
  const all = envelopeBlocks(card);
  const b = all[target];
  const recipient = target === "front-center"; // written on the envelope itself; here, only how it looks
  const I = BLOCK_ICON[b.type];
  // the first edit makes the whole envelope the letter's own (no longer following the style's defaults)
  const put = (next: Block) => setCard({ envelope: { blocks: { ...Object.fromEntries(ENV_SLOTS.map((s) => [s, all[s]])), [target]: next } } });
  return (
    <>
      <div className="mb-3 flex items-center gap-1.5">
        <I size={20} className="shrink-0 text-violet" />
        <span className="mr-auto truncate font-hand text-lg text-muted">{ui.names.slots[target]}</span>
        {/* slots are fixed: clearing leaves the block in place, blank */}
        <button type="button" aria-label={ui.clear} title={ui.clear} disabled={recipient ? !(card.recipient ?? slotText(card, target)) : isEmpty(b, card)}
          onClick={() => recipient ? setCard({ recipient: "" }) : put({ ...newBlock(SLOT_TYPE[target]), id: target } as Block)}
          className="grid h-10 w-10 place-items-center rounded-lg text-wax transition hover:bg-ink/5 disabled:opacity-25">
          <Trash2 size={18} />
        </button>
      </div>
      {recipient && <p className="mb-4 text-base text-muted">{ui.editor.toHint}</p>}
      <BlockEditor key={target} b={b} looks={recipient} card={card} limit={SLOT_LIMIT[target]} set={(patch) => put({ ...b, ...patch } as Block)} />
    </>
  );
}
