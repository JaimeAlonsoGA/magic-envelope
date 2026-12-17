import "server-only";
import { randomBytes } from "node:crypto";
import { address } from "../email/safe";
import { same } from "../email/secret.server";
import { keyed, seal, unseal } from "./crypto.server";
import { db } from "./db.server";
import { askUrl, personFrom, type Person } from "./google-id.server";
import { getCookie, setCookie } from "./http.server";
import { removeAccount } from "./letters.server";
import { createAccount, findAccount, holdsAddress } from "./session.server";

/**
 * "Continue with Google", in three steps: we send them there, Google sends them back with a code, and the page they
 * were on asks us to finish. Until then nothing is decided, so a link to the second step does nothing by itself.
 *
 * Who gets in where:
 * 1. Google's own id for a person opens the account it is linked to, and no other. The address plays no part, so
 *    a Google account that changes its address neither loses its account nor gets into somebody else's.
 * 2. An id we don't know joins the account that holds its address only if Google runs that mailbox (gmail.com, or an
 *    organization's own domain), because then Google knows whose it is today. And only if no other Google account
 *    is linked to it: an organization can give an address to somebody new.
 * 3. Anywhere else Google only knows that it was theirs once. To get into the account that holds that address they
 *    show it's them, once, with a code to it or a passkey. If there is none they get one that shows the address
 *    without holding it: whoever proves the address later gets their own, and never finds somebody else inside.
 */
const MINUTES = 10, WAIT = 15;
type Asked = { by: string; nonce: string; verifier: string; back: string; code?: string };
type Waiting = { by: string; id: string; email: string };

const random = () => randomBytes(32).toString("base64url");
export const STATE = /^[\w-]{43}$/;
/** The pages that can offer it. Anything else goes home: nobody is sent out of the site, whatever is asked. */
const PAGES = /^\/(?:(?:es|fr|pt|it|de)|edit\/[\w-]{1,40}(?:\/invite)?)?$/;
export const pageOf = (path: string) => (PAGES.test(path) ? path : "/");

const row = (what: "ask" | "wait", state: string) => keyed(`google-${what}`, state);
const hashId = (sub: string) => keyed("google", sub);
/** This browser. It is the same for every tab, so two at once don't get in each other's way. */
const me = async () => { const v = await getCookie("google"); return v && STATE.test(v) ? keyed("google-browser", v) : null; };

async function keep(hash: string, value: Asked | Waiting, account: string | null, minutes: number) {
  await (await db()).query(`insert into challenge (hash, value, account_id, expires_at) values ($1, $2, $3, now() + interval '${minutes} minutes')`, [hash, seal(JSON.stringify(value), hash), account]);
}
/** Takes it out: each works once. Only for the browser it was made for. */
async function once<T extends { by: string }>(hash: string): Promise<(T & { account: string | null }) | null> {
  const [r] = await (await db()).query<{ value: string; account_id: string | null; ok: boolean }>("delete from challenge where hash = $1 returning value, account_id, expires_at > now() as ok", [hash]);
  if (!r?.ok) return null;
  const v = JSON.parse(unseal(r.value, hash)) as T, by = await me();
  return by && same(by, v.by) ? { ...v, account: r.account_id } : null;
}

/** The address of Google to go to. `again`: they're in this account already, and only have to show it's them. */
export async function ask(o: { back: string; lang: string; choose: boolean; again: string | null }) {
  const state = random(), nonce = random(), verifier = random();
  const had = await getCookie("google"), browser = had && STATE.test(had) ? had : random();
  await setCookie("google", browser, (MINUTES + WAIT) * 60, true);
  await keep(row("ask", state), { by: keyed("google-browser", browser), nonce, verifier, back: pageOf(o.back) }, o.again, MINUTES);
  return { state, url: askUrl({ state, nonce, verifier, lang: o.lang, choose: o.choose || !!o.again }) };
}

/** They're back. The code waits, encrypted, for the page to ask; only the first one counts. Answers where they were. */
export async function back(state: string, code: string | null): Promise<string> {
  const { query } = await db(), hash = row("ask", state);
  const [r] = await query<{ value: string }>("select value from challenge where hash = $1", [hash]);
  if (!r) return "/";
  const v = JSON.parse(unseal(r.value, hash)) as Asked, by = await me();
  if (by && same(by, v.by) && !v.code) {
    if (code) await query("update challenge set value = $2 where hash = $1 and value = $3", [hash, seal(JSON.stringify({ ...v, code }), hash), r.value]);
    else await query("delete from challenge where hash = $1", [hash]);
  }
  return pageOf(v.back);
}

/** in: that account is open to them. code: first they show the account that holds this address is theirs. other: it doesn't open the account they're in. */
export type Finished = { in: string; fresh: boolean } | { code: string } | "other" | "no";

/** `account`: the one this browser is signed in to. */
export async function finish(state: string, account: string | null): Promise<Finished> {
  const v = await once<Asked>(row("ask", state));
  if (!v?.code || (v.account && v.account !== account)) return "no";
  const who = await personFrom(v.code, v.verifier, v.nonce), email = who && address(who.email);
  if (!who || !email) return "no";
  const person = { ...who, email };
  if (v.account) return (await opens(person, v.account)) ? { in: v.account, fresh: false } : "other";
  const r = await enter(person);
  if ("code" in r) await keep(row("wait", state), { by: v.by, id: hashId(person.sub), email }, null, WAIT);
  return r;
}

type Link = { account: string; deleting: boolean };
async function linked(sub: string): Promise<Link | null> {
  const [r] = await (await db()).query<Link>("select g.account_id as account, a.deleting_at is not null as deleting from google g join account a on a.id = g.account_id where g.id_hash = $1", [hashId(sub)]);
  return r ?? null;
}
/** Links them if neither has another: true if, in the end, they are. */
async function link(sub: string, account: string) {
  await (await db()).query("insert into google (id_hash, account_id) values ($1, $2) on conflict do nothing", [hashId(sub), account]);
  return (await linked(sub))?.account === account;
}
async function opens(p: Person, account: string) {
  const l = await linked(p.sub);
  return l ? l.account === account : p.sure && (await holdsAddress(account, p.email)) && (await link(p.sub, account));
}

class Taken extends Error {}
async function enter(p: Person): Promise<{ in: string; fresh: boolean } | { code: string }> {
  // twice, in case the same person is getting in from two places at once
  for (let i = 0; ; i++) {
    const l = await linked(p.sub);
    if (l && !l.deleting) return { in: l.account, fresh: false };
    if (l) await removeAccount(l.account); // it was asked to go: that comes first
    const held = await findAccount(p.email);
    if (held && !held.deleting) return p.sure && (await link(p.sub, held.id)) ? { in: held.id, fresh: false } : { code: p.email };
    if (held && p.sure) await removeAccount(held.id);
    try {
      const id = await (await db()).tx(async (q) => {
        const made = await createAccount(p.email, { holds: p.sure, q });
        if (!made || !(await q("insert into google (id_hash, account_id) values ($1, $2) on conflict do nothing returning account_id", [hashId(p.sub), made])).length) throw new Taken();
        return made;
      });
      return { in: id, fresh: true };
    } catch (e) {
      if (!(e instanceof Taken) || i > 1) throw e;
    }
  }
}

/**
 * They chose a Google account and then got in another way, as we asked. From now on it opens this account too, in
 * place of the one it had, if this is the account that holds the address Google showed.
 */
export async function linkWaiting(state: string | null | undefined, account: string) {
  if (!state || !STATE.test(state)) return;
  const v = await once<Waiting>(row("wait", state));
  if (!v || !(await holdsAddress(account, v.email))) return;
  await (await db()).tx(async (q) => {
    if ((await q("select 1 from google where id_hash = $1", [v.id])).length) return;
    await q("delete from google where account_id = $1", [account]);
    await q("insert into google (id_hash, account_id) values ($1, $2) on conflict do nothing", [v.id, account]);
  });
}
