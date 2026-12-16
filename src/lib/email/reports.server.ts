import "server-only";
import { names, read, take, update } from "../records.server";
import { keyed, same } from "./secret.server";

/**
 * "Report this email", and stopping a host. Whoever got an email can report it, once; the link in it says which
 * letter, which guest and which host. When three different mailboxes report a host, their emails stop until we look
 * (scripts/reports.mjs). Hosts are known by the same keyed hash as everywhere else: there is no address here.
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
/** Reports nobody added to in 90 days go. What is stopped stays stopped. */
export async function sweepReports() {
  const old = Date.now() - 90 * 24 * 3600_000;
  for (const { name, at } of await names("mail/report/")) if (at < old) await take<Reports>(name, (r) => r.at < old);
}
