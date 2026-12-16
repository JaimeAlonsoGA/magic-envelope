"use client";

import { useId } from "react";
import { ADD_GROUPS, suggestedBlocks } from "@/lib/blocks";
import { cardStyle } from "@/lib/envelope";
import { useUI } from "@/lib/locale";
import type { BlockType, Card } from "@/lib/model";
import { haptic } from "@/lib/native";
import { MoreButton } from "../expand";
import { BlockPicture } from "./block-picture";

/**
 * What can be added. In sight, only the few blocks that suit this occasion and aren't there yet. Under More, all of
 * them by what someone wants to do: always in the same place, whatever the invitation, so it's learnt once.
 * Four to a row, or two. `all`: More is open, and stays so for the next thing to add.
 */
export function AddPanel({ card, onAdd, all, onAll }: { card: Card; onAdd: (type: BlockType) => void; all: boolean; onAll: (all: boolean) => void }) {
  const ui = useUI();
  const s = cardStyle(card);
  const id = useId();
  const row = (key: keyof typeof ui.addGroups, types: readonly BlockType[]) => (
    <section key={key} role="group" aria-labelledby={`${id}-${key}`} data-group={key}>
      <h2 id={`${id}-${key}`} className="mb-1.5 text-sm text-muted">{ui.addGroups[key]}</h2>
      <div className="grid grid-cols-2 gap-x-2 gap-y-2.5 @[19rem]:grid-cols-4">
        {types.map((type) => (
          <button key={type} type="button" onClick={() => { haptic(); onAdd(type); }}
            className="group min-w-0 rounded-lg text-center transition-transform active:scale-[.97] focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet">
            <span className="block rounded-lg outline-2 outline-offset-2 outline-transparent group-hover:outline group-hover:outline-ink/25"><BlockPicture type={type} s={s} /></span>
            <span className="-mx-1 mt-1.5 block text-sm leading-tight">{ui.blocks[type]}</span>
          </button>
        ))}
      </div>
    </section>
  );
  const first = suggestedBlocks(card);
  return (
    <div>
      {first.length > 0 && row("suggested", first)}
      <MoreButton open={all} onClick={() => onAll(!all)} controls={`${id}-all`} className="mt-2" />
      <div id={`${id}-all`} hidden={!all} className="space-y-4 pt-1">{ADD_GROUPS.map(([key, types]) => row(key, types))}</div>
    </div>
  );
}
