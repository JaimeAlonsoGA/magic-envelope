"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReplyLetter } from "./model";
import type { CoverId } from "./reply";
import type { StyleId } from "./styles";

/**
 * What this browser keeps of answering a letter: the draft, until it's sent, and the token that opens the exchange.
 * The token is the only way back to it: the link alone shows nothing (lib/replies.server.ts).
 */
export type Draft = { text: string; name: string; style?: StyleId; cover?: CoverId };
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
/** Once it went: whether we emailed them, and a link that opens it for them, to send some other way. */
export type Sent = { notified?: "email" | null; link?: string };
const KNOWN: SendError[] = ["rate", "full", "closed", "turn", "gone"];
export async function postWith(url: string, body: object, headers: Record<string, string> = {}): Promise<[SendResult, Sent]> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
    const got = (await r.json().catch(() => ({}))) as Sent & { error?: SendError };
    if (r.ok) return ["ok", { notified: got.notified, link: got.link }];
    return [got.error && KNOWN.includes(got.error) ? got.error : "failed", {}];
  } catch {
    return ["failed", {}];
  }
}
export const post = async (url: string, body: object, headers: Record<string, string> = {}) => (await postWith(url, body, headers))[0];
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
export async function sendReply(link: Link, d: Draft): Promise<[SendResult, Sent]> {
  const { token, n } = keptFor(link), k = byKey(link);
  // opened from a notice on this device: the key writes, where this browser has no exchange of its own
  if (k) {
    const out = await postWith("/api/reply", { ...link, k, n: keyed.get(link.id) ?? 0, ...d });
    if (out[0] === "ok") keepFor(link, { draft: undefined });
    return out;
  }
  const out = await postWith("/api/reply", { ...link, ...linksHere(link), token, n, ...d });
  if (out[0] === "ok") keepFor(link, { n: n + 1, draft: undefined });
  return out;
}

/* ───────────── A key from a notice ─────────────
 * `/c/<id>/answer#k=…`: it opens one exchange on any device. Kept by letter, so the letter's own page finds it too.
 */
const KEY_RE = /^r[0-9a-f]{20}\.[A-Za-z0-9_-]{32}$/;
const keyKey = (id: string) => `me:reply-key:${id}`;
/** The key in this page's address, taken out of it at once so it isn't left in the history. */
export function keyFromHash(id: string): string | null {
  const k = new URLSearchParams(location.hash.slice(1)).get("k");
  if (!k || !KEY_RE.test(k)) return keyFor(id);
  keep(keyKey(id), k);
  history.replaceState(history.state, "", location.pathname + location.search);
  return k;
}
export const keyFor = (id: string) => { const k = recall<string>(keyKey(id)); return k && KEY_RE.test(k) ? k : null; };
export const forgetKey = (id: string) => keep(keyKey(id), null);
/** How many letters the exchange a key opened had, as last read. */
const keyed = new Map<string, number>();
/** This browser writes with the key: it has no exchange of its own on this letter. */
const byKey = (link: Link) => (keptFor(link).n ? null : keyFor(link.id));
/** What a key opens: its letters, whose side it is, and whether it writes. */
export type Keyed = { letters: ReplyLetter[]; me: "guest" | "host"; write: boolean; thread?: string };
export async function readKeyed(id: string, k: string): Promise<Keyed | null | undefined> {
  const r = await fetch(`/api/reply?id=${id}`, { headers: { "x-reply-key": k }, cache: "no-store" }).catch(() => null);
  if (r?.status === 404) return null;
  return r?.ok ? ((await r.json()) as Keyed) : undefined;
}

/** The guest leaves an address to hear back. */
export async function askToHear(link: Link, email: string): Promise<boolean> {
  const k = byKey(link);
  const r = await fetch(`/api/reply?id=${link.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...(k ? { "x-reply-key": k } : { "x-reply-token": keptFor(link).token }) }, body: JSON.stringify({ email }) }).catch(() => null);
  return !!r?.ok;
}

/** This browser's exchange over a letter, read when there is one. `null`: nothing was sent from here, or it's gone. */
export function useExchange(link: Link | undefined) {
  const [letters, setLetters] = useState<ReplyLetter[] | null | undefined>(undefined);
  const id = link?.id, g = link?.g;
  const load = useCallback(async () => {
    if (!id) return setLetters(null);
    const k = keptFor({ id, g }), key = k.n ? null : keyFor(id);
    if (key) {
      const got = await readKeyed(id, key);
      if (got?.me === "guest") { keyed.set(id, got.letters.length); return setLetters(got.letters); }
      if (got === null) forgetKey(id); // deleted, or not this side's
      return setLetters(got === undefined ? [] : null);
    }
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
