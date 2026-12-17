"use client";

import { Loader2, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createDraft, setLastLang } from "@/lib/drafts";
import { useLang, useUI } from "@/lib/locale";
import { KINDS, type Card, type Kind } from "@/lib/model";
import { OCCASION, isLetterKind } from "@/lib/occasions";
import { OccasionPicker } from "./occasion-picker";
import { SketchButton } from "./sketch";

/** The assistant's note travels with the new draft to the editor (this tab only). */
export const noteKey = (draftId: string) => `me:note:${draftId}`;
/** A suggested illustration waits in its image block, ready to generate with one tap. */
export const imagePromptKey = (blockId: string) => `me:imgprompt:${blockId}`;
/** What was being written survives a reload or a detour (this tab only). */
const TEXT_KEY = "me:describe";

/** Ideas in sight before More: the four leads and the two people write most. */
const FIRST: Kind[] = ["event", "launch", "letter", "party", "birthday", "wedding"];

const GAP = /\[[^\][\n]{1,40}\]/g;
type State = "idle" | "busy" | "failed" | "limited" | "today" | "offline" | "short" | "gaps";

/**
 * Say what you're celebrating, get an invitation: the server turns the description into a draft (occasion,
 * style, language, blocks, guests) and the editor opens on it. Ideas fill in a sentence to complete.
 * Whatever happens here, starting without AI is one tap away.
 * The text lives in the box itself, not in state: people write before the page has finished loading, and the
 * page being drawn again would put back what it knew of, which is nothing.
 */
export function Assistant() {
  const ui = useUI();
  const lang = useLang();
  const t = ui.landing;
  const router = useRouter();
  const [asGiven, setAsGiven] = useState(false); // the box holds an idea nobody has filled in yet
  const [state, setState] = useState<State>("idle");
  const [idea, setIdea] = useState<Kind | null>(null);
  const [before, setBefore] = useState(""); // the person's own words an idea replaced
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let saved = "";
    try { saved = sessionStorage.getItem(TEXT_KEY) ?? ""; } catch {}
    if (!saved) return;
    if (area.current && !area.current.value) area.current.value = saved;
  }, []);

  /** An idea nobody has filled in yet: nothing to keep, and nothing to send. */
  const ideaOf = (k: Kind) => t.idea[k] ?? t.ideaFor[isLetterKind(k) ? "letter" : k === "webinar" ? "online" : "gather"].replace("{k}", ui.kinds[k]);
  const isIdea = (s: string) => KINDS.some((k) => ideaOf(k) === s.trim());
  const written = () => area.current?.value ?? "";
  const write = (next: string) => {
    if (area.current && area.current.value !== next) area.current.value = next;
    setAsGiven(isIdea(next));
    setState((s) => (s === "busy" ? s : "idle"));
    try { sessionStorage.setItem(TEXT_KEY, isIdea(next) ? "" : next); } catch {}
  };
  const selectGap = (s: string) => requestAnimationFrame(() => {
    const el = area.current;
    const gap = [...s.matchAll(GAP)][0];
    if (!el) return;
    el.focus();
    if (gap) el.setSelectionRange(gap.index, gap.index + gap[0].length);
  });
  const pickIdea = (k: Kind) => {
    const text = written();
    setBefore(text.trim() && !isIdea(text) ? text : "");
    setIdea(k);
    write(ideaOf(k));
    selectGap(ideaOf(k));
  };
  /** Tapping inside "[day]" takes all of it, so typing replaces it. */
  const onTap = () => {
    const el = area.current;
    if (!el || el.selectionStart !== el.selectionEnd) return;
    const hit = [...el.value.matchAll(GAP)].find((m) => m.index < el.selectionStart && el.selectionStart < m.index + m[0].length);
    if (hit) el.setSelectionRange(hit.index, hit.index + hit[0].length);
  };

  const go = async () => {
    if (state === "busy") return;
    const text = written();
    if (text.trim().length < 8) { setState("short"); area.current?.focus(); return; }
    if (isIdea(text)) { setState("gaps"); selectGap(text); return; }
    if (!navigator.onLine) return setState("offline");
    setState("busy");
    try {
      const now = new Date();
      const today = `${now.toLocaleDateString("en", { weekday: "long" })} ${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const r = await fetch("/api/assistant", {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({ text, today, lang }),
      });
      if (r.status === 429) return setState(((await r.json().catch(() => null)) as { error?: string } | null)?.error === "today" ? "today" : "limited");
      if (!r.ok) throw new Error(String(r.status));
      const { card, guests, notes, imagePrompts } = (await r.json()) as { card: Card; guests: { id: string; name: string }[]; notes: string; imagePrompts: Record<string, string> };
      setLastLang(card.lang);
      const id = createDraft(card, { guests });
      try {
        if (notes) sessionStorage.setItem(noteKey(id), notes);
        for (const [blockId, prompt] of Object.entries(imagePrompts ?? {})) sessionStorage.setItem(imagePromptKey(blockId), prompt);
        sessionStorage.removeItem(TEXT_KEY);
      } catch {}
      router.push(`/edit/${id}`);
    } catch {
      setState(navigator.onLine ? "failed" : "offline");
    }
  };

  const busy = state === "busy";
  const problem = state === "failed" ? t.failed : state === "limited" ? t.limited : state === "today" ? t.today : state === "offline" ? t.offline : state === "short" ? t.short : state === "gaps" ? t.fillIn : null;
  // an occasion already picked carries over, so nothing has to be chosen twice
  const manual = `/new?lang=${lang}${idea ? `&kind=${idea}` : ""}`;

  return (
    <div className="w-full max-w-xl font-hand">
      <form noValidate aria-busy={busy} onSubmit={(e) => { e.preventDefault(); void go(); }}>
        <label htmlFor="describe" className="sr-only">{t.ask}</label>
        <div className={`rounded-2xl border bg-sheet p-3 shadow-[0_2px_14px_-6px_rgb(0_0_0/.2)] focus-within:border-violet focus-within:ring-2 focus-within:ring-violet/25 ${problem ? "border-wax" : "border-ink/30"}`}>
          <textarea ref={area} id="describe" onChange={(e) => write(e.target.value)} onClick={onTap} readOnly={busy}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void go(); } }}
            rows={3} maxLength={2000} placeholder={t.placeholder} aria-invalid={state === "short" || state === "gaps" || undefined} aria-describedby="describe-status"
            className="block w-full resize-none bg-transparent px-1 text-lg leading-snug outline-none [field-sizing:content] max-h-72 min-h-20 placeholder:text-muted/80 read-only:opacity-60" />
        </div>
        <div id="describe-status" role="status" className="mt-2 text-center text-base empty:hidden">
          {busy && <span className="sr-only">{t.working}</span>}
          {problem && <p className="text-wax">{problem}</p>}
          {!problem && !busy && before && (
            <button type="button" className="min-h-9 text-violet underline-offset-4 hover:underline" onClick={() => { write(before); setBefore(""); setIdea(null); area.current?.focus(); }}>{ui.undo}</button>
          )}
        </div>
        <SketchButton type="submit" tone="wax" size="lg" seed="create" aria-disabled={busy} className="mt-3 w-full">
          {busy ? <><Loader2 size={20} className="animate-spin" aria-hidden /> {t.working}</> : <><Sparkles size={20} aria-hidden /> {t.go}</>}
        </SketchButton>
      </form>

      <section aria-label={t.ideas} className="mt-5">
        <div className="lg:relative lg:left-1/2 lg:w-[46rem] lg:max-w-[calc(100vw-2.5rem)] lg:-translate-x-1/2">
          <OccasionPicker center first={FIRST} list="flex flex-wrap justify-center gap-2"
            item={(k) => (
              <button type="button" disabled={busy} aria-pressed={idea === k && asGiven} onClick={() => pickIdea(k)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-ink/30 px-3.5 text-base transition-colors hover:border-solid hover:border-ink/60 hover:bg-ink/[.03] disabled:opacity-40 aria-pressed:border-solid aria-pressed:border-violet aria-pressed:bg-violet-soft/40 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet">
                <span aria-hidden>{OCCASION[k].emoji}</span> {ui.kinds[k]}
              </button>
            )} />
        </div>
      </section>
      <p className="mt-4 text-center">
        <Link href={manual} className={`inline-flex min-h-11 items-center rounded-md px-3 text-lg underline decoration-dotted underline-offset-4 hover:decoration-solid focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet ${state === "failed" || state === "limited" || state === "today" ? "font-bold text-violet" : "text-muted hover:text-ink"}`}>{t.noAI}</Link>
      </p>
    </div>
  );
}

/** What the assistant prepared, on top of the invitation it made. Closed for good with ×. */
export function AssistantNote({ draftId }: { draftId: string }) {
  const ui = useUI();
  const [note, setNote] = useState(() => {
    try { return typeof window === "undefined" ? null : sessionStorage.getItem(noteKey(draftId)); } catch { return null; }
  });
  if (!note) return null;
  const close = () => {
    try { sessionStorage.removeItem(noteKey(draftId)); } catch {}
    setNote(null);
  };
  return (
    <aside className="relative rounded-xl border border-dashed border-violet/40 bg-violet-soft/40 p-3 pr-12" aria-label={ui.assistant.note}>
      <p className="flex gap-2 text-base leading-snug"><Sparkles size={17} className="mt-0.5 shrink-0 text-violet" aria-hidden /> {note}</p>
      <button type="button" onClick={close} aria-label={ui.thanks.close} title={ui.thanks.close}
        className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-ink/5 hover:text-ink">
        <X size={17} aria-hidden />
      </button>
    </aside>
  );
}
