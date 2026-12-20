import "server-only";
import { complain } from "../account/http.server";
import { ownerOf } from "../account/letters.server";
import { listTitle } from "../blocks";
import type { Card } from "../model";
import { SITE_URL } from "../site";
import { guestTurn, newKey, readThread, untellGuest } from "../replies.server";
import { address } from "./safe";
import { connectionMark, personOf } from "./secret.server";
import { hostAddress, sendNotice, tellReply } from "./sending.server";

/**
 * "You have a letter", to the owner: the email of the account their letter is saved in, or else the one they confirmed
 * to send its invitations. At most one an hour for each letter (replies.server.ts counts). It says nothing of who wrote
 * or what: those are a stranger's words, and our emails only carry ours and the host's. Its link opens that letter on
 * any device, with a key in the fragment. `net`: the network it came from; one can use up a fifth of a day's notices.
 */
export async function tellOwner(id: string, card: Card, thread: string, net: string) {
  try {
    const address = (await ownerOf(id)) ?? (await hostAddress(id));
    const key = address && (await newKey(id, thread, "host"));
    if (address && key) await sendNotice(address, { title: listTitle(card), lang: card.lang, link: answerLink(id, key) }, net);
  } catch (e) {
    complain("notice", e); // the letter is there anyway
  }
}

/** Where a key opens an exchange. The key is in the fragment: no server sees it, nor keeps it in a log. */
export const answerLink = (id: string, key: string) => `${SITE_URL}/c/${id}/answer#k=${key}`;

/**
 * The owner answered: the guest hears of it by email, at the address the host has for them (`given`, from their list,
 * only for a personal link) and the one they left to hear back. One an hour for each exchange; the link in it lets them
 * read and answer on any device. True: it went to at least one.
 */
export async function tellGuest(id: string, card: Card, thread: string, given: string | null, net: string): Promise<boolean> {
  try {
    const turn = await guestTurn(id, thread);
    if (!turn) return false;
    const to = [...new Map([given, turn.asked].flatMap((a) => (a && address(a) ? [[personOf(address(a)!), address(a)!] as const] : []))).values()];
    let sent = false;
    for (const a of to) {
      const key = await newKey(id, thread, "guest", true);
      if (key && (await sendNotice(a, { title: listTitle(card), lang: card.lang, link: answerLink(id, key), to: "guest" }, net))) sent = true;
    }
    if (!sent) await untellGuest(id, thread);
    return sent;
  } catch (e) {
    complain("notice", e);
    return false;
  }
}

/** What the API, MCP and the app say once an answer went: how the guest heard, and a link to tell them. */
export async function toldGuest(o: { id: string; reply: string; card: Card }, email: string | undefined, link: boolean | undefined, net: string) {
  const t = await readThread(o.id, o.reply);
  const notified = (await tellGuest(o.id, o.card, o.reply, t?.guestId ? email ?? null : null, net)) ? "email" as const : null;
  const key = link ? await newKey(o.id, o.reply, "guest", true) : null; // theirs: it lets them answer too, on any device
  return { notified, ...(key ? { link: answerLink(o.id, key) } : {}) };
}

/** One of them reported a letter that was written back: to whoever looks after the site. `net`: the network it came from. */
export async function tellReported(id: string, thread: string, net: string) {
  try {
    await tellReply(id, thread, await connectionMark("notices", net)); // the same mark as for reported letters: they share their limits
  } catch (e) {
    complain("report", e); // it's in the list anyway
  }
}
