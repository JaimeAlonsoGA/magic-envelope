"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReplyLetter } from "./model";
import type { StyleId } from "./styles";

/**
 * What this browser keeps of answering a letter: the draft, until it's sent, and the token that opens the exchange.
 * The token is the only way back to it: the link alone shows nothing (lib/replies.server.ts).
 */
export type Draft = { text: string; name: string; style?: StyleId };
type Kept = { token: string; /** Letters already in the exchange, as far as this browser knows. */ n: number; draft?: Draft };
export type Link = { id: string; g?: string };

const keyOf = (k: Link) => `me:reply:${k.id}${k.g ? `:${k.g}` : ""}`;
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
function recall<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
function keep(key: string, v: unknown) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode, or full: it lasts as long as the page */ }
}

/* a page that can't store anything still has to send with the token it wrote with */
const memory = new Map<string, Kept>();
export function keptFor(link: Link): Kept {
  const key = keyOf(link), k = recall<Kept>(key) ?? memory.get(key);
  if (k?.token) return k;
  const made = { token: newToken(), n: 0 };
  memory.set(key, made);
  return made;
}
export function keepFor(link: Link, change: Partial<Kept>) {
  const next = { ...keptFor(link), ...change };
  memory.set(keyOf(link), next);
  keep(keyOf(link), next);
}
const answerKey = (thread: string) => `me:answer:${thread}`;
export const answerDraft = (thread: string) => recall<Draft>(answerKey(thread)) ?? undefined;
export const keepAnswer = (thread: string, d: Draft | null) => keep(answerKey(thread), d);

/* ───────────── Sending ───────────── */

export type SendError = "failed" | "rate" | "full" | "closed" | "turn" | "gone";
export type SendResult = "ok" | SendError;
const KNOWN: SendError[] = ["rate", "full", "closed", "turn", "gone"];
export async function post(url: string, body: object, headers: Record<string, string> = {}): Promise<SendResult> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
    if (r.ok) return "ok";
    const { error } = (await r.json().catch(() => ({}))) as { error?: SendError };
    return error && KNOWN.includes(error) ? error : "failed";
  } catch {
    return "failed";
  }
}
/** The personal links of this letter used in this browser. If its owner stopped one, the link for everybody doesn't get around it. */
export function linksHere({ id, g }: Link): { also?: string[] } {
  if (g) return {};
  const also = new Set<string>();
  try {
    for (const key of Object.keys(localStorage)) {
      const m = /^me:(?:reply|opened|rsvp):([\w-]+):([\w-]{4,16})$/.exec(key);
      if (m?.[1] === id) also.add(m[2]);
    }
  } catch { /* private mode */ }
  return also.size ? { also: [...also].slice(0, 20) } : {};
}
export async function sendReply(link: Link, d: Draft): Promise<SendResult> {
  const { token, n } = keptFor(link);
  const r = await post("/api/reply", { ...link, ...linksHere(link), token, n, ...d });
  if (r === "ok") keepFor(link, { n: n + 1, draft: undefined });
  return r;
}

/** This browser's exchange over a letter, read when there is one. `null`: nothing was sent from here, or it's gone. */
export function useExchange(link: Link | undefined) {
  const [letters, setLetters] = useState<ReplyLetter[] | null | undefined>(undefined);
  const id = link?.id, g = link?.g;
  const load = useCallback(async () => {
    if (!id) return setLetters(null);
    const k = keptFor({ id, g });
    if (!k.n) return setLetters(null);
    const r = await fetch(`/api/reply?id=${id}`, { headers: { "x-reply-token": k.token }, cache: "no-store" }).catch(() => null);
    if (r?.ok) {
      const { letters } = (await r.json()) as { letters: ReplyLetter[] };
      if (letters.length !== k.n) keepFor({ id, g }, { n: letters.length });
      setLetters(letters);
    } else if (r?.status === 404) { keepFor({ id, g }, { n: 0 }); setLetters(null); } // the owner deleted it
    else setLetters((was) => was ?? []); // can't tell now
  }, [id, g]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  return { letters, load };
}

/* ───────────── Opened ───────────── */

/** Is it theirs? Their own opening says nothing to them. */
const isOwner = (id: string) => (recall<{ publishedId?: string }[]>("me:drafts") ?? []).some((d) => d?.publishedId === id);
/** Somebody has just opened the envelope. Once for each browser; if it doesn't arrive, the next time. */
export function tellOpened(link: Link) {
  const key = `me:opened:${link.id}${link.g ? `:${link.g}` : ""}`;
  if (recall(key) || isOwner(link.id)) return;
  void fetch("/api/opened", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(link), keepalive: true })
    .then((r) => { if (r.ok) keep(key, 1); }, () => {});
}

/* ───────────── What the host has already opened ───────────── */

const SEEN = "me:letters-seen";
export const seenLetters = () => recall<Record<string, number>>(SEEN) ?? {};
export const sawLetter = (thread: string, at: number) => keep(SEEN, { ...seenLetters(), [thread]: at });
