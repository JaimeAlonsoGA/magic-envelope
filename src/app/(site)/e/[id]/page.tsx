"use client";

import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { AccountDialog } from "@/components/account/account-dialog";
import { SketchButton, SketchLink } from "@/components/sketch";
import { useAccount } from "@/lib/account/client";
import { browserHeader } from "@/lib/browser-id";
import { importDraft, useDrafts } from "@/lib/drafts";
import { useHydrated } from "@/lib/hooks";
import { useLang, useUI } from "@/lib/locale";
import { homePath } from "@/lib/paths";
import { ACCOUNT_TEXT } from "@/lib/ui-account";
import { REPLY_TEXT } from "@/lib/ui-reply";

/**
 * /e/<id>#<editKey> → pulls the card into this device's drafts and opens the editor. Without a key (the email that says
 * there is a letter): opens it if it's here, or as soon as signing in brings it.
 */
export default function ImportPage({ params }: PageProps<"/e/[id]">) {
  const { id } = use(params);
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const key = location.hash.slice(1);
    if (!key) return;
    const ac = new AbortController();
    fetch(`/api/card/${id}`, { headers: { "x-edit-key": key, ...browserHeader() }, signal: ac.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ card, guests }) => router.replace(`/edit/${importDraft(id, key, card, guests)}`))
      .catch(() => !ac.signal.aborted && setFailed(true));
    return () => ac.abort();
  }, [id, router]);

  const hydrated = useHydrated(), bare = hydrated && !location.hash.slice(1);
  const here = useDrafts().find((d) => d.publishedId === id)?.id;
  // from a letter written back, opened with its key: straight to it
  useEffect(() => {
    if (!bare || !here) return;
    const r = new URLSearchParams(location.search).get("r");
    router.replace(r && /^r[0-9a-f]{20}$/.test(r) ? `/edit/${here}/reply/${r}` : `/edit/${here}/invite`);
  }, [bare, here, router]);

  if (bare && !here) return <SignInFirst />;
  return (
    <div className="grid min-h-dvh place-items-center">
      {failed ? <Failed /> : <div className="text-6xl text-muted">✉</div>}
    </div>
  );
}

function SignInFirst() {
  const lang = useLang(), { on, me } = useAccount();
  const [asking, setAsking] = useState(false);
  const [late, setLate] = useState(false); // signed in, and what's saved had time to arrive
  const inside = !!me && !me.out;
  useEffect(() => { if (!inside) return; const w = setTimeout(() => setLate(true), 8000); return () => clearTimeout(w); }, [inside]);
  if (on === false || (inside && late)) return <div className="grid min-h-dvh place-items-center"><Failed /></div>;
  return (
    <main lang={lang} className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center font-hand" aria-busy={on === null || inside || undefined}>
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      {on && !inside && <>
        <h1 className="text-2xl">{REPLY_TEXT[lang].signIn}</h1>
        <SketchButton tone="primary" onClick={() => setAsking(true)}>{ACCOUNT_TEXT[lang].entry}</SketchButton>
        {asking && <AccountDialog start="account" onClose={() => setAsking(false)} />}
      </>}
    </main>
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
