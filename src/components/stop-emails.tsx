"use client";

import { useState } from "react";
import { EMAIL_TEXT } from "@/lib/email/text";
import { usePageMeta } from "@/lib/hooks";
import { useLang } from "@/lib/locale";
import type { Lang } from "@/lib/model";
import { SketchButton } from "./sketch";

type State = "ask" | "busy" | "done" | "undone" | "failed";

export function StopEmails({ token, lang }: { token: string | null; lang: Lang | null }) {
  const mine = useLang();
  const l = lang ?? mine;
  const t = EMAIL_TEXT[l].stopPage;
  const [state, setState] = useState<State>("ask");
  usePageMeta(l, t.title);
  const go = async (again: boolean) => {
    setState("busy");
    const r = await fetch(`/api/email/stop?t=${encodeURIComponent(token!)}${again ? "&again=1" : ""}`, { method: "POST" }).catch(() => null);
    setState(r?.ok ? (again ? "undone" : "done") : "failed");
  };
  return (
    <main lang={l} className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-5 px-6 text-center font-hand">
      <p className="text-6xl" aria-hidden>✉</p>
      <h1 className="text-3xl font-bold">{t.title}</h1>
      <p className="text-lg text-muted">{token ? t.text : t.bad}</p>
      <p role="status" className="text-lg empty:hidden">{state === "done" ? t.done : state === "undone" ? t.undone : state === "failed" ? t.failed : null}</p>
      {token && (state === "done"
        ? <SketchButton key="undo" onClick={() => void go(true)}>{t.undo}</SketchButton>
        : <SketchButton key="go" tone="wax" aria-disabled={state === "busy"} onClick={() => { if (state !== "busy") void go(false); }}>{t.go}</SketchButton>)}
    </main>
  );
}

/** "Report it": an email, by the pass in its link, or a letter, from its page. Opening it changes nothing: it takes a tap. */
export function Report({ token, letter, lang }: { token: string | null; letter: string | null; lang: Lang | null }) {
  const mine = useLang(), l = lang ?? mine;
  const t = { ...EMAIL_TEXT[l].reportPage, ...(letter ? EMAIL_TEXT[l].reportLetter : {}) }, { bad, failed } = EMAIL_TEXT[l].stopPage;
  const [state, setState] = useState<"ask" | "busy" | "done" | "failed">("ask");
  usePageMeta(l, t.title);
  const go = async () => {
    if (state === "busy") return;
    setState("busy");
    const r = await (letter ? fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: letter }) }) : fetch(`/api/email/report?t=${encodeURIComponent(token!)}`, { method: "POST" })).catch(() => null);
    setState(r?.ok ? "done" : "failed");
  };
  return (
    <main lang={l} className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-5 px-6 text-center font-hand">
      <p className="text-6xl" aria-hidden>✉</p>
      <h1 className="text-3xl font-bold">{t.title}</h1>
      {state !== "done" && <p className="text-lg text-muted">{token || letter ? t.text : bad}</p>}
      <p role="status" className="text-lg empty:hidden">{state === "done" ? t.done : state === "failed" ? failed : null}</p>
      {(token || letter) && state !== "done" && <SketchButton tone="wax" aria-disabled={state === "busy"} onClick={() => void go()}>{t.go}</SketchButton>}
    </main>
  );
}
