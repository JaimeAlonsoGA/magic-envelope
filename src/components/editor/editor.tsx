"use client";

import { ArrowDown, ArrowUp, CopyPlus, Eye, Home, Mail, Palette, PencilLine, Plus, RotateCw, ScrollText, Send, Trash2, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { BLOCK_ICON, addBlock, hasContent, listTitle, newBlock } from "@/lib/blocks";
import { useSaving } from "@/lib/account/client";
import { changes } from "@/lib/changes";
import { exampleGuest, useDraft } from "@/lib/drafts";
import { envelopeOf } from "@/lib/envelope";
import { useHydrated, useOrigin, usePageMeta, useWide } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import type { Block, BlockType, Card } from "@/lib/model";
import { haptic } from "@/lib/native";
import { usePublish } from "@/lib/publish";
import { homePath } from "@/lib/paths";
import { suggestions, type Focus } from "@/lib/suggest";
import { TwinNote } from "../account/notes";
import { AssistantNote } from "../assistant";
import { CardView } from "../card/card-view";
import { EnvelopeFlip } from "../craft";
import { InvitePanel } from "../invite/invite";
import { NewLetters, useNewLetters } from "../reply/new-letters";
import { useErrorText } from "../invite/outcome";
import { NoDraft } from "../no-draft";
import { Sheet, SidePanel } from "../sheet";
import { SketchButton, SketchLink } from "../sketch";
import { Behind, Suggestions } from "../suggestions";
import { AddPanel } from "./add-panel";
import { BlockEditor } from "./block-editor";
import { ClosureButton } from "./closure-editor";
import { EnvelopeCanvas, EnvelopeTargetEditor, type EnvTarget } from "./envelope-editor";
import { SpareProvider } from "./spare";
import { StylePanel } from "./style-panel";
import { useHistory } from "./use-history";

type Panel = "add" | "theme" | null;
type Canvas = "letter" | "envelope";

export function Editor({ id }: { id: string }) {
  const hydrated = useHydrated();
  useSaving();
  const [draft, save] = useDraft(id);
  if (!hydrated) return <div className="min-h-dvh" aria-busy />;
  if (!draft) return <NoDraft />;
  return <Workbench draft={draft} save={save} />;
}

/**
 * One screen: the invitation and its envelope, edited by tapping them, and a panel with what can be done.
 * The main button switches the panel between editing and inviting; /invite is the same screen, inviting.
 * Wide screens keep the panel on the right. On a phone it comes up from the bottom.
 */
function Workbench({ draft, save }: { draft: NonNullable<ReturnType<typeof useDraft>[0]>; save: ReturnType<typeof useDraft>[1] }) {
  const ui = useUI();
  const lang = useLang();
  const wide = useWide();
  const t = ui.editor;
  const { id, card } = draft;
  const fresh = useNewLetters(draft); // letters written back, not opened yet
  const inviting = usePathname().endsWith("/invite");
  const list = suggestions(card, ui);
  const [selected, setSelected] = useState<{ id: string; focus?: Focus } | null>(null);
  const [canvas, setCanvas] = useState<Canvas>("letter"); // a phone shows one at a time
  const [side, setSide] = useState<"front" | "back">("front");
  const [envTarget, setEnvTarget] = useState<EnvTarget | null>(null); // an envelope slot or the seal
  const [panel, setPanel] = useState<Panel>(null);
  const [allBlocks, setAllBlocks] = useState(false); // everything that can be added, or only what suits
  const [who, setWho] = useState<string | null>(null); // the guest the invitation is shown for
  const [update, setUpdate] = useState<"done" | "failed" | null>(null);
  const origin = useOrigin();
  const pub = usePublish(id);
  const errorText = useErrorText();
  const history = useHistory(id, card, (next) => save({ card: next }));
  usePageMeta(lang, inviting ? ui.invite.title : t.title);

  // Both addresses are this same screen, so the switch needs no trip to the server (and works offline).
  const at = useRef<Record<"edit" | "invite", number>>({ edit: 0, invite: 0 });
  const go = (to: "edit" | "invite") => {
    at.current[to === "invite" ? "edit" : "invite"] = scrollY;
    if (to === "invite") at.current.invite = 0;
    window.history.pushState(null, "", `/edit/${id}${to === "invite" ? "/invite" : ""}`);
  };
  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    // on a phone the two states have different heights; side by side, the invitation never moves
    if (matchMedia("(min-width: 64rem)").matches) return;
    scrollTo(0, at.current[inviting ? "invite" : "edit"]);
    if (inviting) root.current?.querySelector<HTMLElement>("[data-panel]")?.focus({ preventScroll: true });
  }, [inviting]);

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

  const setCard = (patch: Partial<Card>, key = Object.keys(patch).join()) => { setUpdate(null); history.commit({ ...card, ...patch }, key); };
  const setBlocks = (blocks: Block[], key?: string) => setCard({ blocks }, key ?? "");
  const guest = (draft.guests ?? []).find((g) => g.id === who && g.name.trim()) ?? exampleGuest(draft);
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
    return b.id;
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
  /** Tapping the invitation edits it, also while inviting. */
  const select = (blockId: string, focus?: Focus) => {
    setPanel(null); setEnvTarget(null); setCanvas("letter"); setSelected({ id: blockId, focus });
    if (inviting) go("edit");
  };
  const selectSlot = (target: EnvTarget) => {
    setPanel(null); setSelected(null); setEnvTarget(target);
    if (target === "seal") setSide("back");
    if (inviting) go("edit");
  };
  const runUpdate = () => { setUpdate(null); pub.ensure().then(() => { setUpdate("done"); haptic("success"); }, () => setUpdate("failed")); };
  const current = behind
    ? <Behind rsvpNew={draft.rsvpNew} busy={pub.busy} error={update === "failed" ? errorText(pub.error) : null} onUpdate={runUpdate} />
    : update === "done" ? <p role="status" className="text-base text-muted">{t.updated}</p> : null;
  const status = draft.twin ? <div className="space-y-2"><TwinNote draft={draft} />{current}</div> : current;

  // with nothing selected, a wide panel offers the styles; an empty letter always offers what to add
  const idle: Panel = card.blocks.length === 0 && (wide || canvas === "letter") ? "add" : wide ? "theme" : null;
  const shown: Panel = sel || envTarget ? null : panel ?? idle;
  const open = !inviting && !!(sel || shown || envTarget);
  const SelIcon = sel ? BLOCK_ICON[sel.type] : null;
  const editLabel = sel ? ui.blocks[sel.type] : shown === "add" ? ui.add : shown === "theme" ? ui.theme : envTarget === "seal" ? ui.seal : envTarget ? ui.names.slots[envTarget] : "";

  const tools = (
    <>
      {wide || canvas === "letter"
        ? <Tool icon={Plus} label={ui.add} on={wide ? shown === "add" : undefined} onClick={() => openPanel("add")} />
        : <Tool icon={RotateCw} label={ui.turnOver} onClick={() => setSide(side === "front" ? "back" : "front")} />}
      <Tool icon={Palette} label={ui.theme} on={wide ? shown === "theme" : undefined} onClick={() => openPanel("theme")} />
    </>
  );
  const editing = (
    <>
      {envTarget && <EnvelopeTargetEditor key={envTarget} target={envTarget} card={card} setCard={(p, key = `env:${envTarget}`) => setCard(p, key)} />}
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
      {shown === "add" && <AddPanel card={card} onAdd={(type) => select(add(type))} all={allBlocks} onAll={setAllBlocks} />}
      {shown === "theme" && <StylePanel card={card} setCard={setCard} envelope={wide || canvas === "envelope"} />}
    </>
  );
  const inviteList = (
    <InvitePanel draft={draft} save={save} pub={pub} status={status} who={guest?.id ?? null} onWho={setWho}
      onAsk={() => add("rsvp")} missing={wide ? [] : list} onFix={(s) => select(s.blockId, s.focus)} />
  );
  const letter = (
    <CardView card={card} shareUrl={shareUrl} selected={sel?.id} quiet={inviting} onSelect={select} todo={list} guestName={guest?.name} />
  );
  const envelope = <EnvelopeCanvas card={card} guestName={guest?.name} side={side} selected={inviting ? null : envTarget} onSelect={selectSlot}
    onWrite={inviting ? undefined : (recipient) => setCard({ recipient }, "env:front-center")} />;
  const outside = (e: MouseEvent) => { if (e.target === e.currentTarget) close(); };

  return (
    <SpareProvider id={id} spare={draft.spare}>
    <div ref={root} className="flex min-h-dvh flex-col font-hand" onFocusCapture={(e) => { if (!e.target.closest("[data-panel]")) from.current = e.target; }}>
      <header className={`no-print sticky top-0 z-20 flex flex-wrap items-center gap-2 bg-bg/90 px-3 pb-2 pt-[max(.5rem,env(safe-area-inset-top))] backdrop-blur ${wide ? "px-4" : "sm:grid sm:grid-cols-[1fr_auto_1fr]"}`}>
        {/* the page's name for a screen reader: what is being done, and to which invitation */}
        <h1 className="sr-only">{`${inviting ? ui.invite.title : t.title}: ${listTitle(card)}`}</h1>
        <div className="flex items-center gap-2">
          <SketchLink href={homePath(lang)} size="icon" seed="home" aria-label={ui.home} title={ui.home}><Home size={20} aria-hidden /></SketchLink>
          {/* aria-disabled, not disabled: after the last undo, the keyboard stays where it was */}
          <SketchButton seed="undo" aria-disabled={!history.canUndo} onClick={history.undo} className={`!px-3 ${history.canUndo ? "" : "cursor-default opacity-40"}`}>
            <Undo2 size={19} aria-hidden /> <span className={fresh.length ? "max-[419px]:sr-only" : "max-[339px]:sr-only"}>{ui.undo}</span>
          </SketchButton>
        </div>
        {!wide && !inviting && (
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
        )}
        <div className="ml-auto flex items-center gap-1 sm:col-start-3 sm:justify-self-end">
        <NewLetters draft={draft} fresh={fresh} />
        <PreviewLink href={hasContent(card) ? `/edit/${id}/preview` : undefined} label={t.asGuest} />
        <SketchLink href={`/edit/${id}${inviting ? "" : "/invite"}`} tone={inviting ? "plain" : "wax"} seed="switch"
          onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(inviting ? "edit" : "invite"); }}>
          {inviting ? <><PencilLine size={18} aria-hidden /> {ui.edit}</> : <><Send size={18} aria-hidden /> {t.invite}</>}
        </SketchLink>
        </div>
      </header>

      {wide ? (
        <div className="grid flex-1 grid-cols-[minmax(0,1fr)_clamp(22rem,30vw,28rem)] gap-x-4">
          <main className="px-4 pb-16 pt-2" onClick={outside}>
            {!inviting && <div className="mx-auto mb-4 max-w-[36rem] space-y-3 empty:hidden">{status}<AssistantNote draftId={id} /></div>}
            {/* with room to spare the envelope waits beside the letter, always in sight; otherwise, above it */}
            <div className="mx-auto grid justify-center gap-6 min-[86rem]:grid-cols-[minmax(0,24rem)_minmax(0,36rem)]" onClick={outside}>
              <div className="mx-auto w-full max-w-72 self-start text-center min-[86rem]:sticky min-[86rem]:top-20 min-[86rem]:max-w-none">
                {envelope}
                <div className="mt-1 flex flex-wrap items-center justify-center">
                <button type="button" onClick={() => setSide(side === "front" ? "back" : "front")}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-base text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet">
                  <RotateCw size={16} aria-hidden /> {ui.turnOver}
                </button>
                <ClosureButton card={card} on={!inviting && envTarget === "seal"} onClick={() => selectSlot("seal")} />
                </div>
              </div>
              <div className="w-full max-w-[36rem]">{letter}</div>
            </div>
          </main>
          <SidePanel wide label={inviting ? ui.invite.title : editLabel} shows={inviting ? "invite" : sel?.id ?? envTarget ?? shown ?? ""} onClose={inviting ? () => {} : close} from={from}
            about={() => (sel && !inviting ? root.current?.querySelector<HTMLElement>(`[aria-labelledby^="${CSS.escape(sel.id)}-kind"]`) : null)}>
            {inviting ? inviteList : (
              <>
                <nav aria-label={t.tools} className="mb-4 grid grid-cols-2 gap-1 border-b border-dashed border-ink/15 pb-3">{tools}</nav>
                {editing}
              </>
            )}
          </SidePanel>
        </div>
      ) : inviting ? (
        <main className="flex flex-1 flex-col">
          {/* the envelope stays put and the panel slides over it, with the page's own scroll */}
          <div aria-hidden className="sticky top-16 mx-auto mb-5 mt-2 w-[min(18rem,50dvh,100%)] [filter:drop-shadow(0_6px_10px_rgb(0_0_0/.18))]"><EnvelopeFlip env={envelopeOf(card, guest?.name)} side="front" /></div>
          <SidePanel wide={false} label={ui.invite.title} shows="invite" onClose={() => {}} from={from}>{inviteList}</SidePanel>
        </main>
      ) : (
        <>
          <main className={`flex-1 px-3 pt-3 ${open ? "pb-[60dvh]" : "pb-32"}`} onClick={outside}>
            <div className="mx-auto mb-4 max-w-[36rem] space-y-4 empty:hidden">
              {status}
              <AssistantNote draftId={id} />
              {canvas === "letter" && <Suggestions list={list} onPick={(s) => select(s.blockId, s.focus)} />}
            </div>
            {canvas === "envelope" ? <>{envelope}<div className="mt-2 text-center"><ClosureButton card={card} on={envTarget === "seal"} onClick={() => selectSlot("seal")} /></div></> : letter}
          </main>
          {open && <Sheet key={sel ? "block" : shown ?? "envelope"} onClose={close} label={editLabel} from={from} steady={shown === "theme"} title={!!shown || envTarget === "seal"}>{editing}</Sheet>}
          {/* hidden, not removed, under a sheet: closing it gives the keyboard back to the tool that opened it */}
          <nav aria-label={t.tools} className={`no-print fixed inset-x-0 bottom-0 z-30 justify-center px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] ${open ? "hidden" : "flex"}`}>
            <div className="grid w-full max-w-sm grid-cols-2 gap-1 rounded-2xl border border-ink/10 bg-sheet p-1.5 shadow-[0_8px_30px_-8px_rgb(0_0_0/.35)]">{tools}</div>
          </nav>
        </>
      )}
    </div>
    </SpareProvider>
  );
}

/** See it as a guest does: beside Invite, quieter than it, whatever the panel shows. Nothing to see in an empty one. */
function PreviewLink({ href, label }: { href?: string; label: string }) {
  const look = "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2.5 text-lg leading-none hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-offset-2 focus-visible:outline-violet sm:px-3";
  const body = <><Eye size={20} aria-hidden /> <span className="max-[429px]:sr-only">{label}</span></>;
  return href
    ? <Link href={href} title={label} className={look}>{body}</Link>
    : <button type="button" disabled title={label} className={`${look} opacity-40`}>{body}</button>;
}

const tool = "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[.95rem] leading-tight transition-colors hover:bg-ink/5 active:bg-ink/10 focus-visible:outline-2 focus-visible:outline-dashed focus-visible:outline-violet";
/** `on`: it's one of several views of the panel, and this one is showing. */
function Tool({ icon: I, label, on, onClick }: { icon: LucideIcon; label: string; on?: boolean; onClick: () => void }) {
  return <button type="button" aria-pressed={on} onClick={() => { haptic(); onClick(); }} className={`${tool} aria-pressed:bg-violet-soft/50`}><I size={21} aria-hidden /> {label}</button>;
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg transition hover:bg-ink/5 active:scale-90 disabled:opacity-25 max-[359px]:w-9 ${danger ? "text-wax" : ""}`}>
      {children}
    </button>
  );
}
