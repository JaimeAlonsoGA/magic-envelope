"use client";

import { useState } from "react";
import type { Card } from "@/lib/model";
import { haptic } from "@/lib/native";

type Log = { stack: Card[]; key: string; at: number };
/** Kept outside the component, so going to "Invite" and back doesn't lose what can be undone. */
const logs = new Map<string, Log>();
const logOf = (id: string) => {
  const log = logs.get(id) ?? { stack: [], key: "", at: 0 };
  logs.set(id, log);
  return log;
};

/**
 * Undo. Typing in one field (the same `key`) counts as a single step until there's a pause of 800 ms;
 * touching anything else, or giving no key, starts a new one.
 */
export function useHistory(draftId: string, card: Card, apply: (c: Card) => void) {
  const [size, setSize] = useState(() => logOf(draftId).stack.length);
  const commit = (next: Card, key = "") => {
    const log = logOf(draftId), now = Date.now();
    if (!key || key !== log.key || now - log.at > 800) {
      log.stack = [...log.stack.slice(-49), card];
      setSize(log.stack.length);
    }
    log.key = key;
    log.at = now;
    apply(next);
  };
  const undo = () => {
    const log = logOf(draftId), prev = log.stack.pop();
    if (!prev) return;
    setSize(log.stack.length);
    log.key = "";
    haptic();
    apply(prev);
  };
  return { commit, undo, canUndo: size > 0 };
}
