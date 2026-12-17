"use client";

import { useCallback, useEffect, useState } from "react";
import { browserHeader } from "@/lib/browser-id";
import { getDraft, patchDraft } from "@/lib/drafts";
import { renewKey } from "@/lib/edit-key";
import type { Draft, Opened, ReplyEntry, RsvpSummary } from "@/lib/model";

type Rest = { letters: ReplyEntry[]; opened: Opened; closed: string[] };
const NONE: Rest = { letters: [], opened: { guests: {}, shared: 0 }, closed: [] };

/** Who answered, who wrote back and who opened it, read when the page opens, when the host comes back to it, and on request. */
export function useReplies(draft: Draft) {
  const { id: draftId, publishedId: id, editKey: key = "" } = draft;
  const own = !!key || !!draft.saved; // the key, or the account it is saved in
  const [data, setData] = useState<RsvpSummary | null>(null);
  const [rest, setRest] = useState<Rest>(NONE);
  const [state, setState] = useState<"idle" | "loading" | "failed" | "old">("idle");

  const load = useCallback(async (first = false) => {
    if (!id || !own) return;
    setState("loading");
    try {
      const r = await fetch(`/api/card/${id}`, { headers: { "x-edit-key": key, ...(first ? browserHeader() : {}) }, cache: "no-store" });
      const got = (await r.json().catch(() => null)) as { rsvps?: RsvpSummary; replies?: ReplyEntry[] | null; opened?: Opened | null; closed?: string[]; error?: string; old?: true } | null;
      if (got?.error === "old") {
        // a new edit link was made: by this device, which never heard back, or somewhere else
        if (!(getDraft(draftId)?.nextKey && (await renewKey(draftId)) === true)) setState("old");
        return;
      }
      if (!r.ok || !got?.rsvps) throw new Error(String(r.status));
      if (got.old) patchDraft(draftId, { editKey: undefined }, false); // the account opens it; that link doesn't any more
      setData(got.rsvps);
      setRest({ letters: got.replies ?? [], opened: got.opened ?? NONE.opened, closed: got.closed ?? [] });
      setState(got.replies ? "idle" : "failed");
    } catch {
      setState("failed");
    }
  }, [draftId, id, key, own]);

  useEffect(() => {
    const first = setTimeout(() => void load(true), 0);
    const back = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(first); document.removeEventListener("visibilitychange", back); };
  }, [load]);

  /** Takes letters again from a link the host had stopped. */
  const allow = async (link: string) => {
    await fetch(`/api/card/${id}/link`, { method: "PUT", headers: { "x-edit-key": key, "content-type": "application/json" }, body: JSON.stringify({ link, closed: false }) }).catch(() => null);
    await load();
  };
  return { data, ...rest, state, load: useCallback(() => load(), [load]), allow };
}
