"use client";

import { nanoid } from "nanoid";
import { getDraft, patchDraft } from "./drafts";

/**
 * Makes a new edit link for a letter. The new key is written down here before asking for it, so if the answer is
 * lost, asking again with the same one finishes the job and this device never loses its way in. "account": somebody
 * saved it in one, and only that account can.
 */
export async function renewKey(draftId: string): Promise<boolean | "account"> {
  const d = getDraft(draftId);
  if (!d?.publishedId) return false;
  const key = d.nextKey ?? nanoid(32);
  patchDraft(draftId, { nextKey: key }, false);
  const r = await fetch(`/api/card/${d.publishedId}/key`, {
    method: "POST", headers: { "content-type": "application/json", "x-edit-key": d.editKey ?? "" }, body: JSON.stringify({ key }),
  }).catch(() => null);
  if (!r?.ok) {
    if (r?.status === 403 || r?.status === 409) patchDraft(draftId, { nextKey: undefined }, false); // this one isn't going to work
    return r?.status === 409 ? "account" : false;
  }
  patchDraft(draftId, { editKey: key, nextKey: undefined }, false);
  return true;
}
