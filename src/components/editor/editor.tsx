"use client";

import { ArrowDown, ArrowUp, CopyPlus, Eye, Home, Mail, Palette, Plus, RotateCw, ScrollText, Send, Trash2, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { BLOCK_ICON, PALETTE, addBlock, hasContent, listTitle, newBlock } from "@/lib/blocks";
import { changes } from "@/lib/changes";
import { exampleGuest, useDraft } from "@/lib/drafts";
import { useHydrated, useOrigin, usePageMeta } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Block, BlockType, Card } from "@/lib/model";
import { haptic } from "@/lib/native";
import { usePublish } from "@/lib/publish";
import { homePath } from "@/lib/seo";
import { suggestions, type Focus } from "@/lib/suggest";
import { AssistantNote } from "../assistant";
import { CardView } from "../card/card-view";
import { useErrorText } from "../invite/outcome";
import { NoDraft } from "../no-draft";
import { Sheet } from "../sheet";
import { SketchButton, SketchLink } from "../sketch";
import { Behind, Suggestions } from "../suggestions";
import { BlockEditor } from "./block-editor";
import { EnvelopeCanvas, EnvelopeTargetEditor, type EnvTarget } from "./envelope-editor";
import { StylePanel } from "./style-panel";
import { useHistory } from "./use-history";

type Panel = "add" | "theme" | null;
type Canvas = "letter" | "envelope";

/** `fix`: a block to open right away (a suggestion tapped on the invite page). */
export function Editor({ id, fix }: { id: string; fix?: string }) {
  const hydrated = useHydrated();
  const [draft, save] = useDraft(id);
  if (!hydrated) return <div className="min-h-dvh" aria-busy />;
  if (!draft) return <NoDraft />;
  return <Workbench draft={draft} save={save} fix={fix} />;
}

/**
 * Three zones, one job each: the top says where you are and goes on to invite; the middle is the thing
 * itself, edited by tapping it; the bottom holds the tools.
 */
function Workbench({ draft, save, fix }: { draft: NonNullable<ReturnType<typeof useDraft>[0]>; save: ReturnType<typeof useDraft>[1]; fix?: string }) {
  const ui = useUI();
  const lang = useLang();
  const t = ui.editor;
  const { id, card } = draft;
  const list = suggestions(card, ui);
  const [selected, setSelected] = useState<{ id: string; focus?: Focus } | null>(() =>
    fix && card.blocks.some((b) => b.id === fix) ? { id: fix, focus: list.find((s) => s.blockId === fix)?.focus } : null);
  const [canvas, setCanvas] = useState<Canvas>("letter");
  const [side, setSide] = useState<"front" | "back">("front");
  const [envTarget, setEnvTarget] = useState<EnvTarget | null>(null); // an envelope slot or the seal
  const [panel, setPanel] = useState<Panel>(null);
  const [updated, setUpdated] = useState(false);
  const origin = useOrigin();
  const pub = usePublish(id);
  const errorText = useErrorText();
  const history = useHistory(id, card, (next) => save({ card: next }));
  usePageMeta(lang, t.title);

  // the address goes back to plain /edit/<id>: reloading shouldn't open the same block again
  useEffect(() => { if (fix) window.history.replaceState(null, "", `/edit/${id}`); }, [fix, id]);

  const from = useRef<HTMLElement | null>(null);
  const close = useCallback(() => { setSelected(null); setPanel(null); setEnvTarget(null); }, []);
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey && !typing) { e.preventDefault(); history.undo(); }
  });
  useEffect(() => {
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const setCard = (patch: Partial<Card>, key = Object.keys(patch).join()) => { setUpdated(false); history.commit({ ...card, ...patch }, key); };
  const setBlocks = (blocks: Block[], key?: string) => setCard({ blocks }, key ?? "");
  const guest = exampleGuest(draft);
  const sel = card.blocks.find((b) => b.id === selected?.id) ?? null;
  const idx = sel ? card.blocks.indexOf(sel) : -1;
  const shareUrl = draft.publishedId ? `${origin}/c/${draft.publishedId}` : origin;
  const { behind } = changes(draft);

  const patchBlock = (patch: Partial<Block>) =>
    setBlocks(card.blocks.map((b) => (b.id === sel?.id ? ({ ...b, ...patch } as Block) : b)), `${sel?.id}:${Object.keys(patch).join()}`);
  const move = (dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= card.blocks.length) return;
    const next = [...card.blocks];
    [next[idx], next[j]] = [next[j], next[idx]];
    setBlocks(next);
  };
  const add = (type: BlockType) => {
    const b = addBlock(type);
    const next = [...card.blocks];
    const sig = next.findIndex((x) => x.type === "signature");
    // just above the signature, else at the end
    next.splice(sig >= 0 && type !== "signature" ? sig : next.length, 0, b);
    setBlocks(next);
    setPanel(null);
    setSelected({ id: b.id });
  };
  const duplicate = () => {
    if (!sel) return;
    const c = { ...structuredClone(sel), id: newBlock(sel.type).id };
    const next = [...card.blocks];
    next.splice(idx + 1, 0, c);
    setBlocks(next);
    setSelected({ id: c.id });
  };
  const remove = () => {
    if (!sel) return;
    setBlocks(card.blocks.filter((b) => b.id !== sel.id));
    setSelected(null);
    haptic("warn");
  };
  const openPanel = (p: Panel) => { setSelected(null); setEnvTarget(null); setPanel(p); };
  const show = (c: Canvas) => { close(); setCanvas(c); };
  const update = () => { pub.ensure().then(() => { setUpdated(true); haptic("success"); }, () => {}); };

  // an empty letter always offers what to add: there is nothing else to do yet
  const shown: Panel = panel ?? (!sel && !envTarget && card.blocks.length === 0 && canvas === "letter" ? "add" : null);
  const SelIcon = sel ? BLOCK_ICON[sel.type] : null;
  const sheetLabel = sel ? ui.blocks[sel.type] : shown === "add" ? ui.add : shown === "theme" ? ui.theme : envTarget === "seal" ? ui.seal : envTarget ? ui.names.slots[envTarget] : "";

  return (
    <div className="flex min-h-dvh flex-col font-hand" onFocusCapture={(e) => { if (!e.target.closest("[role=dialog]")) from.current = e.target; }}>
      <header className="no-print sticky top-0 z-20 flex flex-wrap items-center gap-x-2 gap-y-2 bg-bg/90 px-3 pb-2 pt-[max(.5rem,env(safe-area-inset-top))] backdrop-blur sm:grid sm:grid-cols-[1fr_auto_1fr]">
        {/* the page's name for a screen reader: the invitation being edited */}
        <h1 className="sr-only">{`${t.title}: ${listTitle(card)}`}</h1>
        <div className="flex items-center gap-2">
          <SketchLink href={homePath(lang)} size="icon" seed="home" aria-label={ui.home} title={ui.home}><Home size={20} aria-hidden /></SketchLink>
          {/* aria-disabled, not disabled: after the last undo, the keyboard stays where it was */}
          <SketchButton seed="undo" aria-disabled={!history.canUndo} onClick={history.undo} className={`!px-3 ${history.canUndo ? "" : "cursor-default opacity-40"}`}>
            <Undo2 size={19} aria-hidden /> <span className="max-[339px]:sr-only">{ui.undo}</span>
          </SketchButton>
        </div>
        <div className="order-last flex w-full justify-center sm:order-none sm:w-auto">
          <div role="group" aria-label={t.editing} className="grid w-full max-w-sm grid-cols-[repeat(auto-fit,minmax(min(100%,8.25rem),1fr))] rounded-3xl bg-ink/[.06] p-1 sm:w-auto sm:min-w-72">
            {([["letter", t.letter, ScrollText], ["envelope", ui.envelope, Mail]] as const).map(([c, label, I]) => (
              <button key={c} type="button" aria-pressed={canvas === c} onClick={() => show(c)}
                className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-lg leading-none transition-colors focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet ${canvas === c ? "bg-sheet text-ink shadow-sm ring-1 ring-ink/15 dark:bg-violet-soft" : "text-muted hover:text-ink"}`}>
                <I size={17} aria-hidden /> {label}
              </button>
            ))}
          </div>
        </div>
        <SketchLink href={`/edit/${id}/invite`} tone="wax" seed="invite" className="ml-auto justify-self-end"><Send size={18} aria-hidden /> {t.invite}</SketchLink>
      </header>

      <main className={`flex-1 px-3 pt-3 ${sel || shown || envTarget ? "pb-[60dvh]" : "pb-32"}`} onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="mx-auto mb-4 max-w-[36rem] space-y-4 empty:hidden">
          {behind ? <Behind rsvpNew={draft.rsvpNew} busy={pub.busy} error={pub.error && errorText(pub.error)} onUpdate={update} />
            : updated && <p role="status" className="text-base text-muted">{t.updated}</p>}
          <AssistantNote draftId={id} />
          {canvas === "letter" && <Suggestions list={list} onPick={(s) => { setPanel(null); setSelected({ id: s.blockId, focus: s.focus }); }} />}
        </div>
        {canvas === "envelope" ? (
          <EnvelopeCanvas card={card} guestName={guest?.name} side={side} selected={envTarget} onSelect={(target) => { setPanel(null); setSelected(null); setEnvTarget(target); }} />
        ) : (
          <CardView card={card} shareUrl={shareUrl} selected={sel?.id} onSelect={(bid) => { setPanel(null); setSelected({ id: bid }); }} guestName={guest?.name} />
        )}
      </main>

      {(sel || shown || envTarget) && (
        <Sheet key={sel ? "block" : shown ?? "envelope"} onClose={close} label={sheetLabel} from={from}>
          {envTarget && <EnvelopeTargetEditor key={envTarget} target={envTarget} card={card} setCard={(p) => setCard(p, `env:${envTarget}`)} />}
          {sel && SelIcon && (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-0.5">
                <SelIcon size={20} className="mr-1.5 shrink-0 text-violet" aria-hidden />
                <h2 className="mr-auto truncate text-lg text-muted">{ui.blocks[sel.type]}</h2>
                <IconBtn label={ui.moveUp} onClick={() => move(-1)} disabled={idx === 0}><ArrowUp size={18} /></IconBtn>
                <IconBtn label={ui.moveDown} onClick={() => move(1)} disabled={idx === card.blocks.length - 1}><ArrowDown size={18} /></IconBtn>
                <IconBtn label={ui.duplicate} onClick={duplicate}><CopyPlus size={18} /></IconBtn>
                <IconBtn label={ui.delete} onClick={remove} danger><Trash2 size={18} /></IconBtn>
              </div>
              <BlockEditor key={`${sel.id}:${selected?.focus ?? ""}`} b={sel} set={patchBlock} card={card} focus={selected?.focus} />
            </>
          )}
          {shown === "add" && (
            <>
              <h2 className="mb-3 text-lg text-muted">{ui.add}</h2>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.25rem),1fr))] gap-2 sm:grid-cols-5">
                {PALETTE.map((type) => {
                  const I = BLOCK_ICON[type];
                  return (
                    <SketchButton key={type} seed={type} className="!px-1 !py-3" onClick={() => add(type)}>
                      <span className="flex flex-col items-center gap-1.5"><I size={24} aria-hidden /><span className="text-sm">{ui.blocks[type]}</span></span>
                    </SketchButton>
                  );
                })}
              </div>
            </>
          )}
          {shown === "theme" && <StylePanel card={card} setCard={setCard} envelope={canvas === "envelope"} />}
        </Sheet>
      )}
        {/* hidden, not removed, under a sheet: closing it gives the keyboard back to the tool that opened it */}
        <nav aria-label={t.tools} className={`no-print fixed inset-x-0 bottom-0 z-30 justify-center px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] ${sel || shown || envTarget ? "hidden" : "flex"}`}>
          <div className="grid w-full max-w-md grid-cols-3 gap-1 rounded-2xl border border-ink/10 bg-sheet p-1.5 shadow-[0_8px_30px_-8px_rgb(0_0_0/.35)]">
            {canvas === "letter"
              ? <Tool icon={Plus} label={ui.add} onClick={() => openPanel("add")} />
              : <Tool icon={RotateCw} label={ui.turnOver} onClick={() => setSide(side === "front" ? "back" : "front")} />}
            <Tool icon={Palette} label={ui.theme} onClick={() => openPanel("theme")} />
            <Tool icon={Eye} label={t.asGuest} href={hasContent(card) ? `/edit/${id}/preview` : undefined} />
          </div>
        </nav>
    </div>
  );
}

const tool = "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[.95rem] leading-tight transition-colors hover:bg-ink/5 active:bg-ink/10 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";
function Tool({ icon: I, label, onClick, href }: { icon: LucideIcon; label: string; onClick?: () => void; href?: string }) {
  const body = <><I size={21} aria-hidden /> {label}</>;
  if (href) return <Link href={href} className={tool}>{body}</Link>;
  return <button type="button" disabled={!onClick} onClick={() => { haptic(); onClick?.(); }} className={`${tool} disabled:opacity-40`}>{body}</button>;
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg transition hover:bg-ink/5 active:scale-90 disabled:opacity-25 max-[359px]:w-9 ${danger ? "text-wax" : ""}`}>
      {children}
    </button>
  );
}
