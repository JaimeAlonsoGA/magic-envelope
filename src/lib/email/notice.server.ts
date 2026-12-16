import "server-only";
import { complain } from "../account/http.server";
import { ownerOf } from "../account/letters.server";
import { listTitle } from "../blocks";
import type { Card } from "../model";
import { SITE_URL } from "../site";
import { sendNotice } from "./sending.server";

/**
 * "You have a letter", to the owner, if they saved theirs to an email. At most one an hour for each letter
 * (replies.server.ts counts). It says nothing of who wrote or what: those are a stranger's words, and our emails
 * only carry ours and the host's.
 */
export async function tellOwner(id: string, card: Card, ip: string) {
  try {
    const address = await ownerOf(id);
    if (address) await sendNotice(address, { title: listTitle(card), lang: card.lang, link: `${SITE_URL}/e/${id}` }, ip);
  } catch (e) {
    complain("notice", e); // the letter is there anyway
  }
}
