import "server-only";
import { loadCardForEdit, OWNER, renewKey, unrenewKey, wasKey, type Proof } from "../store.server";
import { db, hasDatabase } from "./db.server";
import { complain, getCookie, sameOrigin } from "./http.server";
import { accountsOn, readSession } from "./session.server";

/**
 * What a request may open a published letter with: the session, if its account owns it, or else the edit key it
 * brought. For the app's own routes only. The API and MCP never look at cookies, only at the key.
 */
export async function proofOf(req: Request, id: string, key: string): Promise<Proof> {
  if (!(await getCookie("session")) || (req.method !== "GET" && !sameOrigin(req))) return key;
  try {
    const s = (await accountsOn()) ? await readSession() : null;
    if (s && (await (await db()).query("select 1 from letter where account_id = $1 and published_id = $2", [s.account, id])).length) return OWNER;
  } catch (e) {
    complain("access", e); // the key still works without the database
  }
  return key;
}

/** Whether some account has this letter. Fails if it can't be known. */
async function inAccount(id: string): Promise<boolean> {
  if (!hasDatabase()) return false;
  try {
    return (await (await db()).query("select 1 from letter where published_id = $1", [id])).length > 0;
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return false; // no such table: nobody has an account yet
    throw e;
  }
}

/**
 * A new edit key. An account opens its letters without one, so on a letter somebody saved, a new key would take
 * nothing away from them: whoever asks with a key is told so ("account") and nothing changes. The key can't prove
 * which of the two is the host either, because the one that leaked is normally the first one.
 * `save` in letters.server.ts looks again after saving, so the two at the same moment can't both be told yes.
 */
export async function newKey(id: string, proof: Proof, next?: string): Promise<{ key: string } | "account" | null> {
  if (proof === OWNER) return renewKey(id, proof, next);
  if (!(await loadCardForEdit(id, proof)) && !(await wasKey(id, proof))) return null;
  if (await inAccount(id)) return "account";
  const made = await renewKey(id, proof, next);
  if (!made?.fresh) return made;
  let taken = true;
  try {
    taken = await inAccount(id); // saved while we were at it
  } finally {
    if (taken) await unrenewKey(id, made.key);
  }
  return taken ? "account" : made;
}
