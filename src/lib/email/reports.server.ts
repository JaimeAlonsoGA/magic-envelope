import "server-only";
import { names, read, take, update } from "../records.server";
import { keyed, same } from "./secret.server";

/**
 * "Report this email", and stopping a host. Whoever got an email can report it, once; the link in it says which
 * letter, which guest and which host. When three different mailboxes report a host, their emails stop until we look
 * (scripts/reports.mjs). Hosts are known by the same keyed hash as everywhere else: there is no address here.
 * A letter's own page has a link to report it too. Anyone can open that one, so however many times it's used it only
 * asks us to look: if it took letters down by itself, a stranger could take down anybody's.
 */
type Reports = { at: number; letters: Record<string, Record<string, number>>; people: string[] };
type Block = { at: number; why: "reports" | "us" };
export const ENOUGH = 3;
const reportPath = (host: string) => `mail/report/${host}.json`;
const blockPath = (host: string) => `mail/block/${host}.json`;

type About = { letter: string; guest: string; host: string };
const mac = (a: About) => keyed("report", `${a.letter}~${a.guest}~${a.host}`).slice(0, 22);
export const reportToken = (a: About) => `${a.letter}~${a.guest}~${a.host}~${mac(a)}`;
export function readReport(token: string | null | undefined): About | null {
  const m = /^([\w-]{6,32})~([\w-]{4,16})~([\w-]{43})~([\w-]{22})$/.exec(token ?? "");
  const a = m && { letter: m[1], guest: m[2], host: m[3] };
  return a && same(m[4], mac(a)) ? a : null;
}

/** `person`: the mailbox that reports, if we know it; a host can't be stopped by one mailbox saying it many times. */
export async function report({ letter, guest, host }: About, person?: string) {
  let many = 0;
  await update<Reports>(reportPath(host), (now) => {
    const people = [...new Set([...(now?.people ?? []), person ?? `${letter}:${guest}`])].slice(0, 200);
    many = people.length;
    return { at: Date.now(), people, letters: { ...now?.letters, [letter]: { ...now?.letters[letter], [`g:${guest}`]: Date.now() } } };
  });
  console.error(`email: reported, letter ${letter} (${many})`);
  if (many >= ENOUGH) await update<Block>(blockPath(host), (now) => (now ? null : { at: Date.now(), why: "reports" }));
}

export const hostBlocked = async (host: string) => !!(await read<Block>(blockPath(host)));
export async function blockHost(host: string, on: boolean) {
  if (on) await update<Block>(blockPath(host), (now) => now ?? { at: Date.now(), why: "us" });
  else { await take<Block>(blockPath(host), () => true); await take<Reports>(reportPath(host), () => true); } // looked at: the count starts again
}
export async function listReports() {
  const blocked = new Set((await names("mail/block/")).map((n) => n.name.slice("mail/block/".length, -5)));
  const out = [];
  for (const { name } of await names("mail/report/")) {
    const r = await read<Reports>(name), host = name.slice("mail/report/".length, -5);
    if (r) out.push({ host, blocked: blocked.delete(host), last: new Date(r.at).toISOString(), people: r.people.length, letters: Object.keys(r.letters) });
  }
  return [...out, ...[...blocked].map((host) => ({ host, blocked: true, last: "", people: 0, letters: [] as string[] }))];
}
type LetterReport = { first: number; at: number; times: number; from: string[]; /** 1: we were told of it. 2: also that three or more had reported it. */ told?: number };
const letterPath = (id: string) => `mail/letter-report/${id}.json`;
const MANY = 200;
/** A letter was reported from its page. `from`: a mark of the connection. Says how many have, if this one is new. */
export async function reportLetter(id: string, from: string): Promise<number | null> {
  let many: number | null = null;
  await update<LetterReport>(letterPath(id), (now) => {
    const had = now?.from ?? [], known = had.includes(from);
    many = known ? null : Math.min(MANY, (now?.times ?? 0) + 1);
    return known || had.length >= MANY ? null : { ...now, first: now?.first ?? Date.now(), at: Date.now(), times: many!, from: [...had, from] };
  });
  if (many) console.error(`letter: reported, ${id} (${many})`);
  return many;
}
/**
 * Takes the turn to write about a letter: nobody was told of it yet, or three have reported it since. How many have,
 * or null if there's nothing to say. `untell`: it wasn't sent after all, so the next report tries again.
 */
export async function tell(id: string): Promise<{ many: number; untell: () => Promise<unknown> } | null> {
  let many = 0, was = 0;
  const mine = await update<LetterReport>(letterPath(id), (r) => {
    if (!r) return null;
    many = r.times; was = r.told ?? 0;
    const now = many >= ENOUGH ? 2 : 1;
    return now > was ? { ...r, told: now } : null;
  });
  return mine && { many, untell: () => update<LetterReport>(letterPath(id), (r) => (r ? { ...r, told: was } : null)) };
}
export async function listLetterReports() {
  const out = [];
  for (const { name } of await names("mail/letter-report/")) {
    const r = await read<LetterReport>(name);
    if (r) out.push({ letter: name.slice("mail/letter-report/".length, -5), people: r.times, first: new Date(r.first).toISOString(), last: new Date(r.at).toISOString() });
  }
  return out.sort((a, b) => b.people - a.people || (a.last < b.last ? 1 : -1));
}
/** Looked at: it leaves the list. */
export const clearLetterReport = async (id: string) => !!(await take<LetterReport>(letterPath(id), () => true));

/** Reports of a host nobody added to in 90 days go, and those of a letter after 90. What is stopped stays stopped. */
export async function sweepReports() {
  const old = Date.now() - 90 * 24 * 3600_000;
  for (const { name } of await names("mail/letter-report/")) await take<LetterReport>(name, (r) => r.first < old); // from the first one, whoever came after
  for (const { name, at } of await names("mail/report/")) if (at < old) await take<Reports>(name, (r) => r.at < old);
}
