"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { SketchLink } from "@/components/sketch";
import { useAccount } from "@/lib/account/client";
import { browserHeader } from "@/lib/browser-id";
import { importDraft } from "@/lib/drafts";
import { useLang, useUI } from "@/lib/locale";
import { homePath } from "@/lib/paths";
import { ACCOUNT_TEXT } from "@/lib/ui-account";

/** /e/<id>#<editKey> → pulls the card into this device's drafts and opens the editor. */
export default function ImportPage({ params }: PageProps<"/e/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const key = location.hash.slice(1);
    const ac = new AbortController();
    fetch(`/api/card/${id}`, { headers: { "x-edit-key": key, ...browserHeader() }, signal: ac.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ card, guests }) => router.replace(`/edit/${importDraft(id, key, card, guests)}`))
      .catch(() => !ac.signal.aborted && setFailed(true));
    return () => ac.abort();
  }, [id, router]);

  return (
    <div className="grid min-h-dvh place-items-center">
      {failed ? <Failed /> : <div className="text-6xl text-muted">✉</div>}
    </div>
  );
}

/** Its owner turned the edit links off, or deleted it. */
function Failed() {
  const lang = useLang(), a = ACCOUNT_TEXT[lang], ui = useUI();
  const { on } = useAccount();
  return (
    <main lang={lang} className="flex max-w-md flex-col items-center gap-5 px-6 text-center font-hand">
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      <h1 className="text-2xl">{a.deadLink}</h1>
      {on && <p className="text-lg text-muted">{a.deadLinkYours}</p>}
      <SketchLink href={homePath(lang)} tone="primary">{ui.editor.goHome}</SketchLink>
    </main>
  );
}
