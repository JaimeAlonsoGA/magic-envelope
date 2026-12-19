"use client";

import { useCallback, useState } from "react";
import { activeTag } from "./account/here";
import { browserHeader } from "./browser-id";
import { changes, fingerprint, linked, namesOf } from "./changes";
import { getDraft, patchDraft, picturesHere } from "./drafts";
import { renewKey } from "./edit-key";
import { haptic } from "./native";
import type { Card } from "./model";

/** old: a new edit link was made somewhere else. signin: only its account opens it, and nobody is signed in. changed: another device changed it too; look first. */
/** pictures, long: the letter doesn't fit (lib/letter-size.ts). */
export type PublishError = "offline" | "limit" | "failed" | "signin" | "old" | "changed" | "pictures" | "long";
class PublishFailure extends Error {
  constructor(readonly why: PublishError) { super(why); }
}

/** One request per draft at a time: two quick taps must never create two links. */
const running = new Map<string, Promise<string>>();

async function send(draftId: string): Promise<string> {
  const as = getDraft(draftId)?.saved?.as;
  if (as && as === activeTag() && navigator.onLine && (await (await import("./account/sync")).freshen(draftId)) === "changed") throw new PublishFailure("changed");
  const d = getDraft(draftId);
  if (!d) throw new PublishFailure("failed");
  if (!navigator.onLine) throw new PublishFailure("offline");
  const guests = linked(d.guests, d.publishedGuests).map(({ id, name }) => ({ id, name: name.trim() }));
  const r = await fetch("/api/publish", {
    method: "POST",
    headers: { "content-type": "application/json", ...browserHeader() },
    // a picture this letter stops showing stays if another draft here has it
    body: JSON.stringify({ card: d.card, id: d.publishedId, key: d.editKey, guests, ...(d.publishedId ? { keep: [...picturesHere((x) => x.id !== draftId)].slice(0, 500) } : {}) }),
  }).catch(() => { throw new PublishFailure(navigator.onLine ? "failed" : "offline"); });
  if (!r.ok) {
    const why = r.status === 400 || r.status === 403 ? ((await r.json().catch(() => null)) as { error?: string } | null)?.error : "";
    // it was this device that asked for the new one, and never heard back
    if (why === "old" && d.nextKey && (await renewKey(draftId)) === true) return send(draftId);
    throw new PublishFailure(r.status === 429 ? "limit" : r.status === 401 ? "signin" : why === "pictures" || why === "long" || why === "old" ? why : "failed");
  }
  const { id, key, card } = (await r.json()) as { id: string; key?: string; card?: Card };
  // the server may have stored its own copy of the pictures; take it unless the host kept editing meanwhile
  const same = getDraft(draftId)?.card === d.card;
  const now = same && card ? card : d.card;
  patchDraft(draftId, {
    publishedId: id, ...(key ? { editKey: key } : {}), publishedAt: Date.now(), publishedCard: fingerprint(now), publishedGuests: namesOf(d.guests, d.publishedGuests), rsvpNew: undefined,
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
