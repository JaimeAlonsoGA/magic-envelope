import "server-only";
import { after } from "next/server";
import { asksRsvp } from "../blocks";
import type { Card, PublicGuest } from "../model";
import { SITE_URL } from "../site";
import { listRsvps } from "../store.server";
import { sweepVerify } from "../verify.server";
import { names, read, remove, update } from "./db.server";
import { give, left, take, type Asker, type Tally } from "./limits";
import { dailyCap, fromAddress, provider, type Mail, type Sent } from "./provider.server";
import { keyed, personOf, stopToken } from "./secret.server";
import { codeEmail, guestEmail } from "./template";
import type { Purpose } from "../verify.server";
import type { Lang } from "../model";

/**
 * Emails to guests. The address comes with each request and is handed to the provider; what stays here is
 * one record per invitation (mail/sent/<id>.json) saying which guest was written to and when, with the
 * mailbox as a keyed hash. That record is what makes a double click, a retry or a reload send once.
 */
export type Kind = "invite" | "remind";
/** What came of one guest. `later`: it didn't fit today. `soon`: reminded less than a day ago. */
export type Outcome = "sent" | "already" | "busy" | "unreachable" | "later" | "soon" | "answered" | "failed";

type Entry = {
  to: string; state: "sending" | "sent" | "failed" | "unreachable";
  /** When `state` was set. */
  at: number;
  invited?: number; reminded?: number;
  /** The email being sent now, or whose fate we don't know: trying again reuses it, so it can't leave twice. */
  pending?: { kind: Kind; key: string };
  /** The host that asked, as the same id their limits use. An account can later claim it. */
  by: string;
};
type Ledger = { guests: Record<string, Entry> };

const DAY = 24 * 3600_000;
const STUCK = 2 * 60_000; // a send that stopped halfway can be taken up again
const ledgerPath = (id: string) => `mail/sent/${id}.json`;
const stopPath = (person: string) => `mail/stop/${person}.json`;
const dayPath = (t = Date.now()) => `mail/day/${new Date(t).toISOString().slice(0, 10)}.json`;
/** Not a plain id: "__proto__" would be one. */
const slot = (guest: string) => `g:${guest}`;

/** The host as limits and records know them. The same mailbox is the same host, however it's written. */
export const hostId = (address: string) => personOf(address);
const ipId = (ip: string) => keyed(`ip:${dayPath()}`, ip).slice(0, 22);

/* ───────────── Limits ───────────── */

async function reserve(who: Asker, people: string[]): Promise<boolean[]> {
  let ok: boolean[] = [], first = false;
  await update<Tally>(dayPath(), (now) => {
    first = !now;
    const r = take(now ?? {}, who, people, dailyCap());
    ok = r.ok;
    return r.tally;
  });
  if (first) after(() => sweep().catch(() => console.error("email: sweep failed")));
  return ok;
}
const refund = (who: Asker, people: string[]) => (people.length ? update<Tally>(dayPath(), (now) => (now ? give(now, who, people, dailyCap()) : null)) : null);

/** Once a day: counts older than yesterday, spent codes and finished passes go. */
async function sweep() {
  const keep = [dayPath(), dayPath(Date.now() - DAY)];
  await remove((await names("mail/day/")).map((n) => n.name).filter((n) => !keep.includes(n)));
  await sweepVerify();
}

/* ───────────── "Don't email me again" ───────────── */

type Stop = { why: "asked" | "bounced" | "complained"; at: number };
export const stopped = async (person: string) => !!(await read<Stop>(stopPath(person)));
export const stop = (person: string, why: Stop["why"]) => update<Stop>(stopPath(person), (now) => (now && now.why !== "asked" ? null : { why, at: Date.now() }));
/** Taking it back, by the person who asked. An address that bounced or complained stays stopped. */
export async function resume(person: string) {
  const s = await read<Stop>(stopPath(person));
  if (s && s.why !== "asked") return false;
  await remove([stopPath(person)]);
  return true;
}

/** The provider says it didn't arrive: the host sees that, and nothing more is sent to it. */
export async function trouble(address: string, why: "bounced" | "complained", tags: Record<string, string>) {
  const person = personOf(address);
  await stop(person, why);
  const { letter, guest } = tags;
  if (!letter || !guest || !/^[\w-]{6,32}$/.test(letter)) return;
  await update<Ledger>(ledgerPath(letter), (now) => {
    const e = now?.guests[slot(guest)];
    return now && e?.to === person ? { guests: { ...now.guests, [slot(guest)]: { ...e, state: "unreachable", at: Date.now(), pending: undefined } } } : null;
  });
}

/* ───────────── Sending ───────────── */

const headersFor = (person: string) => ({
  "List-Unsubscribe": `<${SITE_URL}/api/email/stop?t=${stopToken(person)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});
const stopLink = (person: string, lang: Lang) => `${SITE_URL}/stop?t=${stopToken(person)}&l=${lang}`;

/** A few at a time: the provider takes ten requests a second, from everyone together. */
async function each<T>(list: T[], work: (x: T) => Promise<void>, at = 3) {
  const rest = [...list];
  await Promise.all(Array.from({ length: at }, async () => { for (let x = rest.shift(); x !== undefined; x = rest.shift()) await work(x); }));
}

/** The code that proves an address. It counts against the same limits as everything else. */
export async function sendCode(address: string, code: string, lang: Lang, ip: string, purpose: Purpose = "send"): Promise<"sent" | "unreachable" | "full" | "failed"> {
  const p = provider(), person = personOf(address);
  if (!p) return "failed";
  const who = { ip: ipId(ip) };
  if (!(await reserve(who, [person]))[0]) return "full";
  const r = await p.send({
    key: `code/${keyed("mail", `${address}:${code}:${Date.now()}`)}`, to: address, from: { name: "Magic Envelope", address: fromAddress() },
    ...codeEmail({ code, lang, purpose, stop: stopLink(person, lang) }), headers: headersFor(person),
  });
  if (r !== "sent") await refund(who, [person]);
  return r === "sent" ? "sent" : r === "bad" ? "unreachable" : r === "full" ? "full" : "failed";
}

export type Job = {
  id: string; card: Card; guests: PublicGuest[]; kind: Kind; ip: string;
  host: { name: string; address: string };
  to: { id: string; email: string }[];
};

export async function sendToGuests({ id, card, guests, kind, ip, host, to }: Job): Promise<Record<string, Outcome>> {
  const p = provider();
  const out = new Map<string, Outcome>();
  const known = new Map(guests.map((g) => [g.id, g]));
  const jobs = [...new Map(to.map((x) => [x.id, x])).values()]
    .flatMap((x) => { const guest = known.get(x.id); if (!guest || !p) { out.set(x.id, "failed"); return []; } return [{ guest, email: x.email, person: personOf(x.email), key: "" }]; });

  const answered = kind === "remind" ? new Set((await listRsvps(id)).map((r) => r.guestId)) : new Set<string | null>();
  const blocked = new Set<string>();
  await each(jobs, async (j) => { if (await stopped(j.person)) blocked.add(j.person); }, 8);
  const by = hostId(host.address);

  // claim: from here on, any other request for the same guest sees it's being sent
  let mine: typeof jobs = [];
  await update<Ledger>(ledgerPath(id), (now) => {
    const next: Ledger = { guests: { ...now?.guests } }, t = Date.now();
    mine = [];
    for (const j of jobs) {
      const e = next.guests[slot(j.guest.id)];
      const last = Math.max(e?.invited ?? 0, e?.reminded ?? 0);
      const no: Outcome | null = blocked.has(j.person) ? "unreachable"
        : answered.has(j.guest.id) ? "answered"
          : e?.state === "sending" && t - e.at < STUCK ? "busy"
            : kind === "invite" && e?.to === j.person && e.invited ? "already"
              : kind === "remind" && t - last < DAY ? "soon" : null;
      if (no) {
        out.set(j.guest.id, no);
        if (no === "unreachable") next.guests[slot(j.guest.id)] = { ...e, to: j.person, state: "unreachable", at: t, by, pending: undefined };
        continue;
      }
      out.delete(j.guest.id);
      const again = e?.to === j.person && e.pending?.kind === kind ? e.pending : null;
      const pending = again ?? { kind, key: `${kind}/${id}/${j.guest.id}/${t}` };
      // a new address is a new person: what was sent to the old one doesn't count for them
      const past = e?.to === j.person ? { invited: e.invited, reminded: e.reminded } : { reminded: e?.reminded };
      next.guests[slot(j.guest.id)] = { ...past, to: j.person, state: "sending", at: t, by, pending };
      mine.push({ ...j, key: pending.key });
    }
    return next;
  });

  const who = { host: by, card: id, ip: ipId(ip) };
  const results = new Map<string, Sent | "later">(mine.map((j) => [j.guest.id, "failed"]));
  let full = false;
  try {
    const ok = await reserve(who, mine.map((j) => j.person));
    mine.forEach((j, i) => { if (!ok[i]) results.set(j.guest.id, "later"); });
    const going = mine.filter((_, i) => ok[i]);
    await each(going, async (j) => {
      if (full) { results.set(j.guest.id, "full"); return; }
      const mail: Mail = {
        key: j.key, to: j.email, from: { name: `${host.name} via Magic Envelope`, address: fromAddress() }, replyTo: host.address,
        ...guestEmail({ card, guest: j.guest.name, host: host.name, kind, link: `${SITE_URL}/c/${id}?g=${j.guest.id}`, stop: stopLink(j.person, card.lang), asks: asksRsvp(card) }),
        headers: headersFor(j.person), tags: { letter: id, guest: j.guest.id },
      };
      const r = await p!.send(mail).catch((): Sent => "failed");
      if (r === "full") full = true;
      results.set(j.guest.id, r);
    });
    await refund(who, going.filter((j) => !["sent", "busy"].includes(results.get(j.guest.id)!)).map((j) => j.person));
  } finally {
    // whatever happened above, nobody is left as "sending"
    await update<Ledger>(ledgerPath(id), (now) => {
      const next: Ledger = { guests: { ...now?.guests } }, t = Date.now();
      for (const j of mine) {
        const e = next.guests[slot(j.guest.id)], r = results.get(j.guest.id)!;
        // a bounce can be quicker than this line
        if (!e || e.state !== "sending" || e.pending?.key !== j.key || r === "busy") continue;
        next.guests[slot(j.guest.id)] = r === "sent" ? { ...e, state: "sent", at: t, pending: undefined, [kind === "invite" ? "invited" : "reminded"]: t }
          : r === "bad" ? { ...e, state: "unreachable", at: t, pending: undefined }
            : r === "failed" ? { ...e, state: "failed", at: t }
              : { ...e, state: e.invited ? "sent" : "failed", at: t, pending: undefined };
      }
      return next;
    });
  }
  for (const j of mine) {
    const r = results.get(j.guest.id)!;
    out.set(j.guest.id, r === "bad" ? "unreachable" : r === "full" ? "later" : r);
  }
  return Object.fromEntries(out);
}

/** For the owner: who was written to and when. No addresses: there are none to give. */
export async function sentStatus(id: string) {
  const l = await read<Ledger>(ledgerPath(id));
  return Object.entries(l?.guests ?? {}).map(([k, e]) => ({ id: k.slice(2), state: e.state, at: e.at, invited: e.invited, reminded: e.reminded }));
}

/** How many more emails this host can send today from here. */
export async function leftToday(who: { address?: string; id: string; ip: string }) {
  return left((await read<Tally>(dayPath())) ?? {}, { host: who.address ? hostId(who.address) : undefined, card: who.id, ip: ipId(who.ip) }, dailyCap());
}
