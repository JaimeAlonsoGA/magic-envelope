"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { getDraft, patchDraft } from "@/lib/drafts";

type Spare = { all: Record<string, unknown>; keep: (key: string, value: unknown) => void };
const Ctx = createContext<Spare | null>(null);

/** The draft's spares (Draft.spare) for every editor inside: written straight to the draft, so they outlive the panel. */
export function SpareProvider({ id, spare, children }: { id: string; spare?: Record<string, unknown>; children: ReactNode }) {
  const keep = (key: string, value: unknown) => patchDraft(id, { spare: { ...getDraft(id)?.spare, [key]: value } }, false);
  return <Ctx.Provider value={{ all: spare ?? {}, keep }}>{children}</Ctx.Provider>;
}

/**
 * What a choice had before another one was picked: a photo, a drawing. Picking that choice again finds it as it was.
 * Kept with the draft; without one (somewhere else), for as long as the editor is open.
 */
export function useSpare<T>(key: string): [T | undefined, (value: T) => void] {
  const ctx = useContext(Ctx);
  const [own, setOwn] = useState<Record<string, unknown>>({});
  const all = ctx?.all ?? own;
  return [all[key] as T | undefined, (value: T) => (ctx ? ctx.keep(key, value) : setOwn((o) => ({ ...o, [key]: value })))];
}
