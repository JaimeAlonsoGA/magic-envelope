"use client";

import { useLang, useUI } from "@/lib/locale";
import { homePath } from "@/lib/paths";
import { SketchLink } from "./sketch";

/** A link to an invitation that lives in another browser (drafts are kept on the device that made them). */
export function NoDraft() {
  const ui = useUI();
  const lang = useLang();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center font-hand">
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      <h1 className="text-2xl">{ui.editor.gone}</h1>
      <SketchLink href={homePath(lang)} tone="primary">{ui.editor.goHome}</SketchLink>
    </main>
  );
}
