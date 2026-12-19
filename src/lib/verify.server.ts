import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { names, read, remove, take, update } from "./records.server";
import { keyed, same } from "./email/secret.server";

/**
 * "This address is mine": a six-digit code by email, then a pass for this browser. It knows nothing about
 * invitations, so anything that needs a confirmed address can use it.
 *
 * Every code and every pass belongs to one purpose, and the purpose is part of what is hashed and of where
 * it is kept: one asked for to send invitations is worth nothing anywhere else, and the reverse.
 * No address is stored, only keyed hashes.
 */
/** send: emails to guests. account: getting into what is saved. */
export const PURPOSES = ["send", "account"] as const;
export type Purpose = (typeof PURPOSES)[number];

const MINUTE = 60_000, DAY = 24 * 60 * MINUTE;
const CODE_LIFE = 10 * MINUTE;
export const CODE_TRIES = 5;
const AGAIN = 30_000; // between one code and the next
/**
 * Anyone can ask for a code for any address, so what strangers do must not get in the way of whose it is. A code
 * belongs to the browser that asked for it: nobody else can use up its tries or replace it. Each connection has a few
 * for each address, with a total so nobody's mailbox is flooded, and a browser where that address already got in has
 * its own, which no stranger can touch.
 */
const PER_HOUR = 4;
const PER_CONNECTION = 5, PER_ADDRESS = 10, PER_KNOWN = 8; // a day
const PASS_DAYS = 90;

/** Who asks. `browser`: the id in its cookie. `few`: this person asked us not to write, so strangers can make us do it less. */
export type Asks = { browser: string; ip: string; known?: boolean; few?: boolean };
type One = { by: string; hash: string; until: number; tries: number };
type Code = { codes: One[]; asked: { t: number; by: string; ip: string; known?: true }[] };
type Pass = { who: string };

/** Exactly this address, for this purpose. */
const whoIs = (purpose: Purpose, address: string) => keyed(`verify:${purpose}`, address);
const codePath = (purpose: Purpose, address: string) => `verify/code/${purpose}-${whoIs(purpose, address)}.json`;
const codeHash = (purpose: Purpose, address: string, code: string) => keyed(`code:${purpose}:${address}`, code);
const short = (what: string, value: string) => keyed(what, value).slice(0, 22);

/** A new code for this address, replacing the one this browser had. Or why not: too soon, or too many. */
export async function newCode(purpose: Purpose, address: string, who: Asks): Promise<{ code: string } | { error: "soon" | "limit" }> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const by = short("browser", who.browser), ip = short("code-ip", who.ip);
  let error: "soon" | "limit" | null = null;
  await update<Code>(codePath(purpose, address), (now) => {
    const t = Date.now(), asked = (now?.asked ?? []).filter((x) => t - x.t < DAY);
    const same = asked.filter((x) => !!x.known === !!who.known && (who.known || x.ip === ip));
    const all = asked.filter((x) => !x.known).length;
    const many = same.filter((x) => t - x.t < 60 * MINUTE).length >= PER_HOUR || same.length >= (who.known ? PER_KNOWN : PER_CONNECTION)
      || (!who.known && all >= (who.few ? PER_CONNECTION : PER_ADDRESS));
    error = asked.some((x) => x.by === by && t - x.t < AGAIN) ? "soon" : many ? "limit" : null;
    if (error) return null;
    return {
      codes: [...(now?.codes ?? []).filter((c) => c.by !== by && c.until > t), { by, hash: codeHash(purpose, address, code), until: t + CODE_LIFE, tries: 0 }],
      asked: [...asked, { t, by, ip, ...(who.known ? { known: true as const } : {}) }],
    };
  });
  return error ? { error } : { code };
}

export type CodeResult = "ok" | "wrong" | "expired" | "tries";
/** The code back, in the browser that asked for it. Each try counts, and a code works once. */
export async function checkCode(purpose: Purpose, address: string, code: string, browser: string | undefined): Promise<CodeResult> {
  let result: CodeResult = "expired";
  const by = browser && short("browser", browser);
  if (by) await update<Code>(codePath(purpose, address), (now) => {
    const c = now?.codes.find((x) => x.by === by);
    if (!now || !c || c.until < Date.now()) { result = "expired"; return null; }
    if (c.tries >= CODE_TRIES) { result = "tries"; return null; }
    const others = now.codes.filter((x) => x !== c);
    if (same(c.hash, codeHash(purpose, address, code))) { result = "ok"; return { ...now, codes: others }; }
    result = c.tries + 1 >= CODE_TRIES ? "tries" : "wrong";
    return { ...now, codes: [...others, { ...c, tries: c.tries + 1 }] };
  });
  return result;
}

/** The code back, for a pass this browser keeps. */
export async function confirm(purpose: Purpose, address: string, code: string, browser: string | undefined): Promise<{ pass: string } | { error: Exclude<CodeResult, "ok"> }> {
  const result = await checkCode(purpose, address, code, browser);
  if (result !== "ok") return { error: result };
  const until = new Date(Date.now() + PASS_DAYS * DAY).toISOString().slice(0, 10).replaceAll("-", "");
  const pass = `${until}.${randomBytes(32).toString("base64url")}`;
  await update<Pass>(passPath(purpose, pass)!, () => ({ who: whoIs(purpose, address) }));
  return { pass };
}

/** The day a pass ends is in its name, so old ones can be cleared without opening them. */
function passPath(purpose: Purpose, pass: string) {
  const m = /^(\d{8})\.[\w-]{43}$/.exec(pass);
  return m ? `verify/pass/${m[1]}-${purpose}-${keyed(`pass:${purpose}`, pass)}.json` : null;
}
const today = () => new Date().toISOString().slice(0, 10).replaceAll("-", "");

/** Does this browser's pass say this address is theirs? */
export async function confirmed(purpose: Purpose, address: string, pass: string): Promise<boolean> {
  const name = passPath(purpose, pass);
  if (!name || pass.slice(0, 8) < today()) return false;
  const p = await read<Pass>(name);
  return !!p && same(p.who, whoIs(purpose, address));
}

/** Clears finished codes and passes. */
export async function sweepVerify() {
  const day = today(), old = Date.now() - DAY;
  for (const n of await names("verify/code/")) if (n.at < old) await take<Code>(n.name, (c) => !c.asked?.some((x) => x.t > old));
  await remove((await names("verify/pass/")).filter((n) => n.name.slice("verify/pass/".length, "verify/pass/".length + 8) < day).map((n) => n.name));
}
