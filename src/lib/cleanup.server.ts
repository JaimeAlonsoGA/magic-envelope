import "server-only";
import { after } from "next/server";
import { sweepUsage } from "./budget.server";
import { hasDatabase, ready } from "./account/db.server";
import { complain } from "./account/http.server";
import { copyShows, removeAccount, tidy } from "./account/letters.server";
import { sweep } from "./email/sending.server";
import { update } from "./records.server";
import { sweepReported } from "./replies.server";
import { doTodo, dueTodos } from "./store.server";

/**
 * Finishes what stopped halfway and clears what is no longer needed: deletions, replaced pictures, uploads nobody
 * used, old codes and counts. Vercel calls it every hour (vercel.json), and so does some ordinary use, so it
 * doesn't depend on one or the other. Doing it twice, or at the same time, does no harm.
 */
const EVERY = 10 * 60_000;
const TURN = "todo-last.json";

export async function clean(): Promise<{ done: number; failed: number } | null> {
  // one at a time: whoever writes the turn does it. That also makes calling the address from outside pointless
  let mine = false;
  await update<{ at: number }>(TURN, (last) => { mine = Date.now() - (last?.at ?? 0) > EVERY; return mine ? { at: Date.now() } : null; });
  if (!mine) return null;
  const out = { done: 0, failed: 0 };
  for (const path of (await dueTodos()).slice(0, 500)) {
    await doTodo(path, copyShows).then(() => out.done++, (e) => { out.failed++; complain("todo", e); });
  }
  await sweep().catch((e) => complain("sweep", e));
  await sweepReported().catch((e) => complain("sweep", e));
  await sweepUsage().catch((e) => complain("usage", e));
  if (hasDatabase() && (await ready())) await tidy().catch((e) => complain("tidy", e));
  return out;
}

let last = 0;
/** After a request, if it's been a while. Nobody waits for it. */
export function cleanSoon() {
  if (Date.now() - last < EVERY) return;
  last = Date.now();
  after(() => clean().catch((e) => complain("clean", e)));
}

/** An account whose deletion just failed: the store is usually back within seconds. */
export function finishSoon(account: string) {
  after(async () => {
    for (const wait of [1, 3, 10, 30]) {
      await new Promise((ok) => setTimeout(ok, wait * 1000));
      try { return await removeAccount(account); } catch (e) { complain("finish deleting", e); }
    }
  });
}
