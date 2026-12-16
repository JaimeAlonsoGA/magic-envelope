"use client";

import { useCallback, useEffect, useState } from "react";
import type { Draft, RsvpSummary } from "@/lib/model";

/** Who answered, read when the page opens, when the host comes back to it, and on request. */
export function useReplies(draft: Draft) {
  const { publishedId: id, editKey: key = "" } = draft;
  const own = !!key || !!draft.saved; // the key, or the account it is saved in
  const [data, setData] = useState<RsvpSummary | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");

  const load = useCallback(async () => {
    if (!id || !own) return;
    setState("loading");
    try {
      const r = await fetch(`/api/card/${id}`, { headers: { "x-edit-key": key }, cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      setData(((await r.json()) as { rsvps: RsvpSummary }).rsvps);
      setState("idle");
    } catch {
      setState("failed");
    }
  }, [id, key, own]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const back = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(first); document.removeEventListener("visibilitychange", back); };
  }, [load]);

  return { data, state, load };
}
