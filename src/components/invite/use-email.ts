"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDraft, patchDraft } from "@/lib/drafts";
import { hostName } from "@/lib/email/safe";
import { channelOf } from "@/lib/guests";
import { useLang } from "@/lib/locale";
import type { Draft, MailState } from "@/lib/model";
import { haptic } from "@/lib/native";
import type { usePublish } from "@/lib/publish";
import type { InviteText } from "@/lib/ui-invite";

/** The host as guests see them, and this browser's proof that the address is theirs. */
export type Host = { name: string; email: string; pass: string };
const KEY = "me:host";
function recallHost(): Host {
  const none = { name: "", email: "", pass: "" };
  try {
    return { ...none, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Host>) };
  } catch {
    return none;
  }
}

export type MailKind = "invite" | "remind";
type Outcome = "sent" | "already" | "busy" | "unreachable" | "later" | "soon" | "answered" | "failed";
type Status = { available: boolean; left?: number; guests?: { id: string; state: "sending" | "sent" | "failed" | "unreachable"; at: number; invited?: number; reminded?: number }[] };
export type CodeError = keyof InviteText["codeError"];
/** How the last round went, until the next one. */
type Report = { sent: number; later: number; failed: string[]; kind: MailKind; /** We stopped this host: trying again does nothing. */ blocked?: boolean };
const BATCH = 10;
const today = () => new Date().toISOString().slice(0, 10); // the limits count days like this

/** The email address written for a guest, if it's the way to reach them. */
const addressOf = (d: Draft | undefined, gid: string) => {
  const g = d?.guests?.find((x) => x.id === gid), c = g && channelOf(g);
  return c?.via === "email" ? c.to : null;
};

/**
 * Emails that Magic Envelope sends for the host. Whether it can, who they're from, and how it went. The server
 * remembers who was written to, so asking twice, from two tabs or after a reload, sends once.
 */
export function useEmail(draft: Draft, pub: ReturnType<typeof usePublish>) {
  const lang = useLang();
  const { id, publishedId, editKey = "" } = draft;
  const own = !!editKey || !!draft.saved; // the key, or the account it is saved in
  const [on, setOn] = useState<boolean | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [spent, setSpent] = useState(""); // the day no more codes could go out, so no email either
  const [held, setHeld] = useState<string[]>([]); // the ones the server left for another day
  const [host, setHostState] = useState(recallHost);
  const [step, setStep] = useState<"who" | "code" | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<CodeError | null>(null);
  const [progress, setProgress] = useState<{ done: number; of: number } | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const waiting = useRef<{ ids: string[]; kind: MailKind; then?: () => void } | null>(null); // what to send once the address is confirmed
  const sending = useRef(false);

  const setHost = (h: Host) => {
    setHostState(h);
    try { localStorage.setItem(KEY, JSON.stringify(h)); } catch {}
  };

  const load = useCallback(async () => {
    const owner = publishedId && own;
    const r = await fetch(`/api/email${owner ? `?id=${publishedId}` : ""}`, { cache: "no-store", headers: owner ? { "x-edit-key": editKey, "x-host-email": recallHost().email } : {} }).catch(() => null);
    const s = r?.ok ? ((await r.json().catch(() => null)) as Status | null) : null;
    if (!s) { setOn((was) => was ?? false); return; }
    setOn(s.available);
    setLeft(s.left ?? null);
    if (s.left) setHeld([]);
    const d = getDraft(id);
    if (!d || !s.guests?.length) return;
    const mail = { ...d.mail }, sent = { ...d.sent }, how = { ...d.how }, reminded = { ...d.reminded };
    let changed = false;
    for (const g of s.guests) {
      const to = addressOf(d, g.id), known = mail[g.id];
      // an address changed since then hasn't been written to; news about the old one isn't about it
      if (!to || (known && (known.to !== to || known.at >= g.at)) || (g.state !== "unreachable" && !g.invited && !g.reminded)) continue;
      mail[g.id] = { to, at: g.at, state: g.state === "unreachable" ? "unreachable" : "sent" };
      if (g.invited && g.state !== "unreachable") { sent[g.id] ??= g.invited; how[g.id] ??= "email"; }
      if (g.reminded) reminded[g.id] = Math.max(reminded[g.id] ?? 0, g.reminded);
      changed = true;
    }
    if (changed) patchDraft(id, { mail, sent, how, reminded }, false);
  }, [id, publishedId, editKey, own]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const back = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(first); document.removeEventListener("visibilitychange", back); };
  }, [load]);

  const note = (gid: string, to: string, what: Outcome, kind: MailKind) => {
    const d = getDraft(id);
    if (!d) return;
    const at = Date.now();
    const state: MailState["state"] | null = what === "sent" || what === "already" ? "sent" : what === "unreachable" ? "unreachable" : null;
    if (!state) return;
    patchDraft(id, {
      mail: { ...d.mail, [gid]: { to, at, state } },
      ...(state === "sent" && kind === "invite" ? { sent: { ...d.sent, [gid]: at }, how: { ...d.how, [gid]: "email" as const } } : {}),
      ...(what === "sent" && kind === "remind" ? { reminded: { ...d.reminded, [gid]: at } } : {}),
    }, false);
  };

  const send = async (ids: string[], kind: MailKind, from: Host, then?: () => void) => {
    if (sending.current || !ids.length) return;
    if (!from.pass) { waiting.current = { ids, kind, then }; setError(null); setStep("who"); return; }
    sending.current = true;
    setReport(null);
    setProgress({ done: 0, of: ids.length });
    const out: Report = { sent: 0, later: 0, failed: [], kind };
    try {
      const pid = await pub.ensure().catch(() => null);
      let rest = [...ids];
      while (rest.length) {
        const now = rest.slice(0, BATCH), d = getDraft(id);
        rest = rest.slice(BATCH);
        const guests = now.flatMap((gid) => { const email = addressOf(d, gid); return email ? [{ id: gid, email }] : []; });
        if (!guests.length) continue;
        const r = pid && d && (d.editKey || d.saved) ? await fetch("/api/email/send", {
          method: "POST", headers: { "content-type": "application/json", "x-edit-key": d.editKey ?? "", "x-host-pass": from.pass },
          body: JSON.stringify({ id: pid, kind, host: { name: from.name, email: from.email }, guests }),
        }).catch(() => null) : null;
        const body = (await r?.json().catch(() => null)) as { results?: Record<string, Outcome>; left?: number; error?: string } | null;
        if (r?.status === 401 || body?.error === "name") {
          setHost({ ...from, pass: r!.status === 401 ? "" : from.pass });
          waiting.current = { ids: [...now, ...rest], kind, then };
          setError(body?.error === "name" ? "name" : null);
          setStep("who");
          return;
        }
        if (r?.status === 503) { setOn(false); return; }
        if (body?.error === "blocked") out.blocked = true;
        if (!r?.ok || !body?.results) { out.failed.push(...now, ...rest); break; } // the rest would fail the same way
        for (const { id: gid, email } of guests) {
          const what = body.results[gid] ?? "failed";
          note(gid, email, what, kind);
          if (what === "sent") out.sent++;
          else if (what === "later") { out.later++; setHeld((h) => [...h, gid]); }
          else if (what === "failed") out.failed.push(gid);
          else if (what !== "already" && what !== "unreachable") setTimeout(load, what === "busy" ? 5000 : 0); // it knows something this tab doesn't
        }
        setLeft(body.left ?? null);
        setProgress({ done: ids.length - rest.length, of: ids.length });
        if (body.left === 0) { out.later += rest.length; break; }
      }
      then?.();
    } finally {
      sending.current = false;
      setProgress(null);
      if (out.sent || out.later || out.failed.length) { setReport(out); haptic(out.failed.length ? "warn" : "success"); }
    }
  };

  const post = async (path: string, body: object) => {
    if (checking) return null;
    setChecking(true);
    setError(null);
    const r = await fetch(`/api/email/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, purpose: "send" }) }).catch(() => null);
    const data = r && r.status !== 204 ? ((await r.json().catch(() => ({}))) as { error?: CodeError; pass?: string }) : {};
    setChecking(false);
    // nothing to wait for: what there was to send goes another way
    if (data.error === "full") { setSpent(today()); waiting.current = null; setStep(null); haptic("warn"); return null; }
    if (!r?.ok) { setError(data.error ?? "failed"); haptic("warn"); return null; }
    return data;
  };
  const askCode = async (name: string, email: string) => {
    const next = { name: name.trim(), email: email.trim().toLowerCase() };
    if (!hostName(next.name) || /[@<>"/\\]|\p{L}\.\p{L}{2}/u.test(next.name)) { setError("name"); return; }
    // the same confirmed address with another name needs no code
    if (next.email === host.email && host.pass) { done({ ...host, name: next.name }); return; }
    if (await post("code", { email: next.email, lang })) { setHost({ ...next, pass: "" }); setStep("code"); }
  };
  const giveCode = async (code: string) => {
    const r = await post("confirm", { email: host.email, code });
    if (r?.pass) done({ ...host, pass: r.pass });
  };
  const done = (h: Host) => {
    setHost(h);
    setError(null);
    setStep(null);
    const w = waiting.current;
    waiting.current = null;
    if (w) void send(w.ids, w.kind, h, w.then);
  };

  return {
    /** Can we write to this guest today? null: we don't know yet. If not, it's their own mail. */
    sends: (gid: string) => (on === null ? null : on && spent !== today() && left !== 0 && !held.includes(gid)),
    on, left, host, step, checking, error, progress, report,
    send: (ids: string[], kind: MailKind, then?: () => void) => void send(ids, kind, host, then),
    askCode, giveCode,
    change: () => { setError(null); setStep("who"); },
    cancel: () => { waiting.current = null; setError(null); setStep(null); },
  };
}
export type Email = ReturnType<typeof useEmail>;
