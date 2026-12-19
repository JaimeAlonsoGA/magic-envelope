import "server-only";
import { complain } from "../account/http.server";
import { ownerOf } from "../account/letters.server";
import { listTitle } from "../blocks";
import type { Card } from "../model";
import { SITE_URL } from "../site";
import { connectionMark } from "./secret.server";
import { sendNotice, tellReply } from "./sending.server";

/**
 * "You have a letter", to the owner, if they saved theirs to an email. At most one an hour for each letter
 * (replies.server.ts counts). It says nothing of who wrote or what: those are a stranger's words, and our emails
 * only carry ours and the host's. `net`: the network it came from; one can use up a fifth of a day's notices.
 */
export async function tellOwner(id: string, card: Card, net: string) {
  try {
    const address = await ownerOf(id);
    if (address) await sendNotice(address, { title: listTitle(card), lang: card.lang, link: `${SITE_URL}/e/${id}` }, net);
  } catch (e) {
    complain("notice", e); // the letter is there anyway
  }
}

/** One of them reported a letter that was written back: to whoever looks after the site. `net`: the network it came from. */
export async function tellReported(id: string, thread: string, net: string) {
  try {
    await tellReply(id, thread, await connectionMark("notices", net)); // the same mark as for reported letters: they share their limits
  } catch (e) {
    complain("report", e); // it's in the list anyway
  }
}
