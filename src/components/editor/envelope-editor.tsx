"use client";

import { Trash2 } from "lucide-react";
import { BLOCK_ICON, isEmpty, newBlock } from "@/lib/blocks";
import { SEAL_ICONS, SEAL_SHAPES, parseSeal, sealValue, type SealMark } from "@/lib/craft";
import { cardStyle, envelopeOf } from "@/lib/envelope";
import { useUI } from "@/lib/locale";
import { SLOT_LIMIT, envelopeBlocks, slotText } from "@/lib/mail";
import { ENV_SLOTS, SLOT_TYPE, type Block, type Card, type EnvSlot } from "@/lib/model";
import { EnvelopeFlip, SLOT_BOX, Seal, TITLE_SIZE, type EnvModel } from "../craft";
import { Placeholder, selectableClass, selectableStyle } from "../selectable";
import { BlockEditor } from "./block-editor";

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

/** The envelope canvas: one face at a time (the toolbar turns it over), tap-to-edit slots and the seal. */
export function EnvelopeCanvas({ card, guestName, side, selected, onSelect, onWrite }: {
  card: Card; guestName?: string; side: "front" | "back"; selected: EnvTarget | null; onSelect: (t: EnvTarget) => void;
  /** Writing who it's for. Without it (inviting), the envelope shows the guest's name. */
  onWrite?: (recipient: string) => void;
}) {
  const ui = useUI();
  const drawn = envelopeOf(card, onWrite ? undefined : guestName);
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
                className={`absolute left-[37%] top-[40%] z-10 h-[36%] w-[26%] !rounded-full ${selectableClass(selected === "seal")}`}
                style={selectableStyle(selected === "seal")}>
                {!card.seal && <span className="grid h-full w-full place-items-center rounded-full border border-dashed font-hand text-xs" style={{ borderColor: env.ink, color: env.ink }}>{ui.seal}</span>}
              </button>
            </>
          ),
        }}
      />
    </div>
  );
}

/** Sheet content for a selected slot (or the seal): the same header and block editor as on the letter. */
export function EnvelopeTargetEditor({ target, card, setCard }: { target: EnvTarget; card: Card; setCard: (p: Partial<Card>) => void }) {
  const ui = useUI();
  if (target === "seal") {
    return (
      <>
        <p className="mb-3 font-hand text-lg text-muted">{ui.seal}</p>
        <SealEditor card={card} setCard={setCard} />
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

/** Seal: a shape and a mark, each chosen by looking at real wax. */
function SealEditor({ card, setCard }: { card: Card; setCard: (p: Partial<Card>) => void }) {
  const ui = useUI();
  const wax = cardStyle(card).wax;
  const mark = parseSeal(card.seal);
  const shape = card.sealShape;
  const pick = (m: SealMark) => setCard({ seal: sealValue(m) });
  const ring = (on: boolean) => (on ? "ring-2 ring-violet ring-offset-2 ring-offset-sheet" : "opacity-85 hover:opacity-100");
  const letters = (v: string, n: number) => [...v.replace(/[^\p{L}\p{N}&]/gu, "").toUpperCase()].slice(0, n).join("");
  const couple = mark.kind === "couple" ? mark : { a: "", b: "" };
  const initials = mark.kind === "initials" ? mark.text : "";

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h2 className="text-sm text-muted">{ui.shape}</h2>
        <div className="flex flex-wrap gap-2">
          {SEAL_SHAPES.map((sh) => (
            <button key={sh} type="button" aria-label={ui.names.shapes[sh]} title={ui.names.shapes[sh]} aria-pressed={shape === sh} onClick={() => setCard({ sealShape: sh })}
              className={`rounded-full p-0.5 transition ${ring(shape === sh)}`}>
              <Seal value={card.seal || "_"} shape={sh} color={wax} size={48} />
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm text-muted">{ui.mark}</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" aria-label={ui.noSeal} title={ui.noSeal} aria-pressed={mark.kind === "none"} onClick={() => pick({ kind: "none" })}
            className={`grid h-12 w-12 place-items-center rounded-full p-0.5 transition ${ring(mark.kind === "none")}`}>
            <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-dashed border-ink/30 text-sm text-muted">∅</span>
          </button>
          <button type="button" aria-label={ui.plainWax} title={ui.plainWax} aria-pressed={mark.kind === "blank"} onClick={() => pick({ kind: "blank" })}
            className={`rounded-full p-0.5 transition ${ring(mark.kind === "blank")}`}>
            <Seal value="_" shape={shape} color={wax} size={44} />
          </button>
          {SEAL_ICONS.map((icon) => {
            const on = mark.kind === "icon" && mark.icon === icon;
            return (
              <button key={icon} type="button" aria-label={ui.names.icons[icon]} title={ui.names.icons[icon]} aria-pressed={on} onClick={() => pick({ kind: "icon", icon })}
                className={`rounded-full p-0.5 transition ${ring(on)}`}>
                <Seal value={`icon:${icon}`} shape={shape} color={wax} size={44} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 @md:grid-cols-2">
        <label className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${mark.kind === "initials" ? "ring-2 ring-violet" : "ring-1 ring-ink/15"}`}>
          <Seal value={`ini:${initials || "ABC"}`} shape={shape} color={wax} size={40} className={initials ? "" : "opacity-50"} />
          <input value={initials} maxLength={3} placeholder={ui.initials} aria-label={ui.names.initials}
            onChange={(e) => { const t = letters(e.target.value, 3); pick(t ? { kind: "initials", text: t } : { kind: "icon", icon: "sparkle" }); }}
            className="w-full min-w-0 bg-transparent text-base uppercase placeholder:normal-case placeholder:text-muted" />
        </label>
        <div className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${mark.kind === "couple" ? "ring-2 ring-violet" : "ring-1 ring-ink/15"}`}>
          <Seal value={`duo:${couple.a || "A"}|${couple.b || "J"}`} shape={shape} color={wax} size={40} className={mark.kind === "couple" ? "" : "opacity-50"} />
          {(["a", "b"] as const).map((k, idx) => (
            <span key={k} className="contents">
              {idx === 1 && <span className="text-wax">♥</span>}
              <input value={couple[k]} maxLength={1} placeholder={k === "a" ? "A" : "J"} aria-label={k === "a" ? ui.firstInitial : ui.secondInitial}
                onChange={(e) => pick({ kind: "couple", ...couple, [k]: letters(e.target.value, 1) })}
                className="w-8 bg-transparent text-center text-base uppercase placeholder:text-muted" />
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
