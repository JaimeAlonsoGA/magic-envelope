import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { names, read, remove, update } from "./email/db.server";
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
const PER_HOUR = 4, PER_DAY = 8;
const PASS_DAYS = 90;

type Code = { hash: string; until: number; tries: number; asked: number[] };
type Pass = { who: string };

/** Exactly this address, for this purpose. */
const whoIs = (purpose: Purpose, address: string) => keyed(`verify:${purpose}`, address);
const codePath = (purpose: Purpose, address: string) => `verify/code/${purpose}-${whoIs(purpose, address)}.json`;
const codeHash = (purpose: Purpose, address: string, code: string) => keyed(`code:${purpose}:${address}`, code);

/** A new code for this address, replacing any other. Or why not: too soon, or too many. */
export async function newCode(purpose: Purpose, address: string): Promise<{ code: string } | { error: "soon" | "limit" }> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  let error: "soon" | "limit" | null = null;
  await update<Code>(codePath(purpose, address), (now) => {
    const t = Date.now(), asked = (now?.asked ?? []).filter((x) => t - x < DAY);
    error = asked.some((x) => t - x < AGAIN) ? "soon" : asked.length >= PER_DAY || asked.filter((x) => t - x < 60 * MINUTE).length >= PER_HOUR ? "limit" : null;
    return error ? null : { hash: codeHash(purpose, address, code), until: t + CODE_LIFE, tries: 0, asked: [...asked, t] };
  });
  return error ? { error } : { code };
}

export type CodeResult = "ok" | "wrong" | "expired" | "tries";
/** The code back. Each try counts, and a code works once. */
export async function checkCode(purpose: Purpose, address: string, code: string): Promise<CodeResult> {
  let result: CodeResult = "expired";
  await update<Code>(codePath(purpose, address), (now) => {
    if (!now?.hash || now.until < Date.now()) { result = "expired"; return null; }
    if (now.tries >= CODE_TRIES) { result = "tries"; return null; }
    if (same(now.hash, codeHash(purpose, address, code))) { result = "ok"; return { ...now, hash: "" }; }
    result = now.tries + 1 >= CODE_TRIES ? "tries" : "wrong";
    return { ...now, tries: now.tries + 1 };
  });
  return result;
}

/** The code back, for a pass this browser keeps. */
export async function confirm(purpose: Purpose, address: string, code: string): Promise<{ pass: string } | { error: Exclude<CodeResult, "ok"> }> {
  const result = await checkCode(purpose, address, code);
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
  await remove([
    ...(await names("verify/code/")).filter((n) => n.at < old).map((n) => n.name),
    ...(await names("verify/pass/")).filter((n) => n.name.slice("verify/pass/".length, "verify/pass/".length + 8) < day).map((n) => n.name),
  ]);
}
