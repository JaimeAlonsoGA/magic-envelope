"use client";

import { useCallback, useState } from "react";
import { changes, fingerprint, named, namesOf } from "./changes";
import { getDraft, patchDraft } from "./drafts";
import { haptic } from "./native";
import type { Card } from "./model";

export type PublishError = "offline" | "limit" | "pictures" | "long" | "failed";
class PublishFailure extends Error {
  constructor(readonly why: PublishError) { super(why); }
}

/** One request per draft at a time: two quick taps must never create two links. */
const running = new Map<string, Promise<string>>();

async function send(draftId: string): Promise<string> {
  const d = getDraft(draftId);
  if (!d) throw new PublishFailure("failed");
  if (!navigator.onLine) throw new PublishFailure("offline");
  const guests = named(d.guests).map(({ id, name }) => ({ id, name: name.trim() }));
  const r = await fetch("/api/publish", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ card: d.card, id: d.publishedId, key: d.editKey, guests }),
  }).catch(() => { throw new PublishFailure(navigator.onLine ? "failed" : "offline"); });
  if (!r.ok) {
    const why = (await r.json().catch(() => null))?.error; // what doesn't fit, so it can be put right
    throw new PublishFailure(r.status === 429 ? "limit" : why === "pictures" || why === "long" ? why : "failed");
  }
  const { id, key, card } = (await r.json()) as { id: string; key: string; card?: Card };
  // the server may have stored its own copy of the pictures; take it unless the host kept editing meanwhile
  const same = getDraft(draftId)?.card === d.card;
  const now = same && card ? card : d.card;
  patchDraft(draftId, {
    publishedId: id, editKey: key, publishedAt: Date.now(), publishedCard: fingerprint(now), publishedGuests: namesOf(d.guests), rsvpNew: undefined,
    ...(same && card ? { card } : {}),
  }, false);
  return id;
}

/** The id of the published letter, as it is on screen right now: created or updated only if it has to be. */
async function ensure(draftId: string): Promise<string> {
  await running.get(draftId)?.catch(() => {});
  const d = getDraft(draftId);
  if (d?.publishedId && !changes(d).unsynced) return d.publishedId;
  const going = running.get(draftId) ?? send(draftId).finally(() => running.delete(draftId));
  running.set(draftId, going);
  return going;
}

/**
 * There is no "publish" step: whatever needs the link (send, share, copy) calls `ensure()` and the link is
 * created, or brought up to date, right there.
 */
export function usePublish(draftId: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<PublishError | null>(null);
  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      return await ensure(draftId);
    } catch (e) {
      setError(e instanceof PublishFailure ? e.why : "failed");
      haptic("warn");
      throw e;
    } finally {
      setBusy(false);
    }
  }, [draftId]);
  return { busy, error, ensure: run };
}
