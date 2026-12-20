"use client";

import { Ban, Flag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { Expand } from "@/components/expand";
import { NoDraft } from "@/components/no-draft";
import { Exchange, quietOver } from "@/components/reply/exchange";
import { SketchLink } from "@/components/sketch";
import { useDraft } from "@/lib/drafts";
import { useFlash, useHydrated, usePageMeta } from "@/lib/hooks";
import { useLang } from "@/lib/locale";
import { SHARED_LINK, type ReplyLetter } from "@/lib/model";
import { signedBy } from "@/lib/reply";
import { answerDraft, keepAnswer, postWith, sawLetter } from "@/lib/replying";
import { REPLY_TEXT } from "@/lib/ui-reply";

type Data = { guestId: string | null; letters: ReplyLetter[] };

/** A letter somebody wrote back, for the host: the same envelope and the same opening as any other. */
export default function ReplyPage({ params }: PageProps<"/edit/[id]/reply/[reply]">) {
  const { id, reply } = use(params);
  const lang = useLang(), t = REPLY_TEXT[lang], hydrated = useHydrated(), router = useRouter();
  const [draft] = useDraft(id);
  const pid = draft?.publishedId, key = draft?.editKey ?? "";
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [said, setSaid] = useState<"" | "reported" | "stopped" | "failed">("");
  const [armed, arm] = useFlash(3000);
  usePageMeta(lang, t.letters);
  const at = `/api/card/${pid}/replies/${reply}`;

  const load = useCallback(async () => {
    const r = pid ? await fetch(at, { headers: { "x-edit-key": key }, cache: "no-store" }).catch(() => null) : null;
    const d = r?.ok ? ((await r.json()) as Data) : null;
    setData(d);
    if (d) sawLetter(reply, d.letters.findLast((l) => l.from === "guest")!.at);
  }, [at, pid, key, reply]);
  useEffect(() => { if (!hydrated) return; const w = setTimeout(load, 0); return () => clearTimeout(w); }, [load, hydrated]);

  if (!hydrated || (draft && data === undefined)) return <div className="min-h-dvh" aria-busy />;
  if (!draft) return <NoDraft />;
  const back = `/edit/${id}/invite`;
  if (!data) return (
    <main lang={lang} className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center font-hand">
      <p className="text-6xl text-muted" aria-hidden>✉</p>
      <h1 className="text-2xl">{t.nothing}</h1>
      <SketchLink href={back} tone="primary">{t.toInvite}</SketchLink>
    </main>
  );

  const call = async (url: string, method: string, body?: object) => {
    const r = await fetch(url, { method, headers: { "x-edit-key": key, "content-type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => null);
    return !!r?.ok;
  };
  const remove = async () => {
    if (!armed) return arm();
    if (await call(at, "DELETE")) { keepAnswer(reply, null); router.replace(back); } else setSaid("failed");
  };
  const listed = data.guestId ? draft.guests?.find((g) => g.id === data.guestId) : undefined, guest = listed?.name.trim();
  // they hear of it where the host has them: by email, from us; in a chat, from the host, with a link that opens it
  const email = listed?.email?.trim() || undefined, phone = listed?.phone?.trim() || undefined;
  return (
    <div lang={lang}>
      <Exchange letters={data.letters} me="host" lang={lang} back={back} backLabel={t.toInvite} canWrite
        draft={() => answerDraft(reply) ?? { text: "", name: signedBy(draft.card) }} onKeep={(d) => keepAnswer(reply, d)}
        onSend={async (d) => { const r = await postWith(at, { ...d, n: data.letters.length, ...(email ? { email } : {}), ...(phone ? { link: true } : {}) }, { "x-edit-key": key }); if (r[0] === "ok") keepAnswer(reply, null); return r; }}
        onSent={() => void load()} chat={phone}
        more={<>
          <p className="font-hand text-base">{data.guestId ? guest && t.throughLink(guest) : t.throughShared}</p>
          <Expand className="flex flex-col items-center font-hand" bodyClass="flex flex-col items-center" buttonClass="hover:!text-current">
            <button type="button" className={quietOver} onClick={() => void remove()}><Trash2 size={16} aria-hidden /> {armed ? t.deleteSure : t.delete}</button>
            {said !== "stopped" && <button type="button" className={quietOver} onClick={async () => setSaid((await call(`/api/card/${pid}/link`, "PUT", { link: data.guestId ?? SHARED_LINK, closed: true })) ? "stopped" : "failed")}><Ban size={16} aria-hidden /> {t.stop}</button>}
            {said !== "reported" && <button type="button" className={quietOver} onClick={async () => setSaid((await call(at, "PUT")) ? "reported" : "failed")}><Flag size={16} aria-hidden /> {t.report}</button>}
          </Expand>
          <p role="status" className="font-hand empty:hidden">{said === "reported" ? t.reported : said === "failed" ? t.failed : said === "stopped" ? (data.guestId ? t.stopped(guest || "…") : t.stoppedShared) : null}</p>
        </>} />
    </div>
  );
}
