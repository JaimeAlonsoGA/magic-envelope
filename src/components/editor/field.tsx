"use client";

import { Bold, UserPlus } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { FIELD, invalid, type FieldKind } from "@/lib/fields";
import { useLang, useUI } from "@/lib/locale";
import { toggleBold } from "@/lib/rich";
import { CONTENT_TEXT } from "@/lib/ui-content";
import { NAME_TOKEN } from "@/lib/personalize";
import { SketchButton } from "../sketch";

/* ───────────── Shared inputs ───────────── */

/** Mutually exclusive options. Labels are words unless the icon is unambiguous. */
export function Choice<V extends string>({ value, options, onChange, label }: { value: V; options: [V, ReactNode, string?][]; onChange: (v: V) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
      {options.map(([v, node, name]) => (
        <SketchButton key={v} seed={v} size="sm" active={value === v} onClick={() => onChange(v)} role="radio" aria-checked={value === v} aria-label={name} title={name}>
          {node}
        </SketchButton>
      ))}
    </div>
  );
}

type FieldProps = {
  kind?: FieldKind; value: string; onChange: (v: string) => void;
  label?: string;
  /** Accessible name when there's no visible label. */
  name?: string; placeholder?: string; autoFocus?: boolean; maxLength?: number; error?: string | false;
  /** Offer inserting the guest's name ({name}) at the cursor. */
  guestName?: boolean;
  /** Offer bold (**words**, lib/rich.ts) for what is selected; Ctrl/⌘+B does it too. */
  bold?: boolean;
};

/**
 * One input for every block. Input type, keyboard and validation come from the field kind (lib/fields.ts),
 * so a value the card would ignore is always flagged here, the same way, everywhere.
 */
export function Field({ kind = "text", value, onChange, label, name, placeholder, autoFocus, maxLength, error, guestName, bold }: FieldProps) {
  const ui = useUI(), lang = useLang();
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const insertName = () => {
    const el = ref.current;
    const at = el?.selectionStart ?? value.length, end = el?.selectionEnd ?? at;
    onChange(value.slice(0, at) + NAME_TOKEN + value.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + NAME_TOKEN.length, at + NAME_TOKEN.length); });
  };
  const embolden = () => {
    const el = ref.current;
    const next = toggleBold(value, el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length);
    onChange(next.text);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(next.start, next.end); });
  };
  const spec = FIELD[kind];
  const hints: Partial<Record<FieldKind, string>> = ui.names.hints;
  const message = error || (touched && invalid(kind, value) && hints[kind]);
  const common = {
    value, placeholder, autoFocus, "aria-invalid": !!message || undefined, "aria-label": label ?? name ?? placeholder,
    onBlur: () => setTouched(true),
    className: `field text-lg ${message ? "!border-wax" : ""}`,
  };
  return (
    <label className="block">
      {label && <span className="mb-0.5 block text-sm text-muted">{label}</span>}
      {kind === "long" ? (
        <textarea ref={ref} {...common} className={`${common.className} min-h-28 resize-y`} maxLength={maxLength} onChange={(e) => onChange(e.target.value)}
          onKeyDown={bold ? (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") { e.preventDefault(); embolden(); } } : undefined} />
      ) : (
        <input ref={ref} {...common} {...spec.input} maxLength={maxLength ?? (kind === "url" ? 2048 : 200)} onChange={(e) => onChange(e.target.value)} />
      )}
      {message && <span className="mt-1 block text-sm text-wax" role="alert">{message}</span>}
      {(guestName || bold) && (
        <span className="mt-2 flex flex-wrap gap-2">
          {bold && (
            // pressing keeps the selection: the words chosen are the ones made bold
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={embolden} title={`${CONTENT_TEXT[lang].edit.bold} (Ctrl+B)`}
              className="inline-flex items-center gap-1 rounded-full bg-violet-soft/50 px-2.5 py-1 text-sm text-ink hover:bg-violet-soft">
              <Bold size={14} strokeWidth={2.75} aria-hidden /> {CONTENT_TEXT[lang].edit.bold}
            </button>
          )}
          {guestName && (
            <button type="button" onClick={insertName} className="inline-flex items-center gap-1 rounded-full bg-violet-soft/50 px-2.5 py-1 text-sm text-ink hover:bg-violet-soft">
              <UserPlus size={14} /> {ui.guestName}
            </button>
          )}
        </span>
      )}
    </label>
  );
}


/** On/off option, the same everywhere in the editor. */
export function Switch({ checked, onChange, children, className = "" }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode; className?: string }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 text-base ${className}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-violet peer-focus-visible:outline-2 peer-focus-visible:outline-dashed peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet
        after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
      {children}
    </label>
  );
}
