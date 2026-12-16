import "server-only";
import { OWNER, type Proof } from "../store.server";
import { db } from "./db.server";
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
