import "server-only";
import { asksRsvp } from "../blocks";
import type { Card, PublicGuest } from "../model";
import { SITE_URL } from "../site";
import { hasGoogle } from "../account/google-id.server";
import { exists, listRsvps } from "../store.server";
import { sweepVerify } from "../verify.server";
import { names, read, remove, take, update } from "../records.server";
import { tellOf } from "../replies.server";
import { give, left, shut, take as takePlaces, type Asker, type Tally } from "./limits";
import { dailyCap, fromAddress, provider, type Mail, type Sent } from "./provider.server";
import { report, reportToken, sweepReports, tell } from "./reports.server";
import { address, esc } from "./safe";
import { keyed, personOf, stopToken } from "./secret.server";
import { hasSecret, seal, unseal } from "../account/crypto.server";
import { codeEmail, guestEmail, noticeEmail } from "./template";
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
/** `host`: the confirmed address the host sent from, sealed: where to tell a host without an account that somebody wrote back. */
type Ledger = { guests: Record<string, Entry>; host?: string };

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
  let ok: boolean[] = [];
  await update<Tally>(dayPath(), (now) => {
    const r = takePlaces(now ?? {}, who, people, dailyCap(), hasGoogle());
    ok = r.ok;
    return r.tally;
  });
  return ok;
}
const refund = (who: Asker, people: string[]) => (people.length ? update<Tally>(dayPath(), (now) => (now ? give(now, who, people, dailyCap()) : null)) : null);

/** The provider takes no more today, from any of us. */
async function shutDay() {
  console.error("email: the provider's quota is used up; no more until tomorrow");
  await update<Tally>(dayPath(), (now) => (now?.shut ? null : shut(now ?? {})));
}
/** Nothing fits today for this asker: known before making a code nobody will get. */
export async function usedUp(kind: "send" | "enter" | "known", ip: string) {
  const now = (await read<Tally>(dayPath())) ?? {}, can = (k: typeof kind) => left(now, { kind: k, ip: ipId(ip) }, dailyCap(), hasGoogle()) > 0;
  return !can(kind) && !(kind === "known" && can("enter"));
}

/** Counts older than yesterday, spent codes, finished passes and old reports go. lib/cleanup.server.ts runs it. */
export async function sweep() {
  const keep = [dayPath(), dayPath(Date.now() - DAY)];
  await remove((await names("mail/day/")).map((n) => n.name).filter((n) => !keep.includes(n)));
  await sweepVerify();
  await sweepReports();
}

/* ───────────── "Don't email me again" ───────────── */

type Stop = { why: "asked" | "bounced" | "complained"; at: number };
export const stopped = async (person: string) => !!(await read<Stop>(stopPath(person)));
export const stop = (person: string, why: Stop["why"]) => update<Stop>(stopPath(person), (now) => (now && now.why !== "asked" ? null : { why, at: Date.now() }));
/**
 * Taking it back, by whoever has the link: it came in an email, so the address works, also if it once bounced or they
 * marked one as spam. Resend keeps a list of its own after those; while it's there nothing arrives, and the next
 * try tells us and stops it again (README).
 */
export const resume = (person: string) => take<Stop>(stopPath(person), () => true);

/** The provider says it didn't arrive: the host sees that, and nothing more is sent to it. */
export async function trouble(address: string, why: "bounced" | "complained", tags: Record<string, string>) {
  const person = personOf(address);
  await stop(person, why);
  const { letter, guest, host } = tags;
  if (!letter || !guest || !/^[\w-]{6,32}$/.test(letter)) return;
  await update<Ledger>(ledgerPath(letter), (now) => {
    const e = now?.guests[slot(guest)];
    return now && e?.to === person ? { ...now, guests: { ...now.guests, [slot(guest)]: { ...e, state: "unreachable", at: Date.now(), pending: undefined } } } : null;
  });
  if (why === "complained" && /^[\w-]{43}$/.test(host ?? "")) await report({ letter, guest, host: host! }, person);
}

/** Someone reports an email they got. Their mailbox counts once, however many emails they report. */
export async function reportFrom(about: { letter: string; guest: string; host: string }) {
  const e = (await read<Ledger>(ledgerPath(about.letter)))?.guests[slot(about.guest)];
  await report(about, e?.to);
}

const NOTICES = 10, NOTICES_FROM_ONE = 2;
/**
 * Tells whoever looks after the site (REPORTS_TO) that a letter was reported: the first time, and once three have.
 * Ten a day at most, so nobody can fill that mailbox or use up the emails of the day, and two from one connection
 * (`from`), so nobody can use those up to hide another letter: the next person who reports that one is heard. The last
 * of the day says so. Without REPORTS_TO nobody is told.
 */
export async function tellReport(letter: string, from: string) {
  const to = address(process.env.REPORTS_TO), p = provider();
  if (!to || !p) return;
  const turn = await tell(letter);
  if (!turn) return;
  const { many } = turn, place = await noticePlace(from);
  if (!place) return void (await turn.untell());
  const text = `${many === 1 ? "Someone reported this letter" : `${many} people have reported this letter`}:\n${SITE_URL}/c/${letter}\n\nTo take it down, or to put it back: scripts/reports.mjs (stop-letter, allow-letter).${place.last ? LAST : ""}`;
  if ((await p.send({ key: `letter-report/${letter}/${many}`, to, from: FROM(), subject: `Letter reported: ${letter}`, text, html: `<p>${esc(text).replaceAll("\n", "<br>")}</p>` })) === "full") await shutDay();
}
/** The same for a letter somebody wrote back, within the same limits: once for each exchange, and not a word of what it says. */
export async function tellReply(letter: string, reply: string, from: string) {
  const to = address(process.env.REPORTS_TO), p = provider();
  if (!to || !p) return;
  const turn = await tellOf(letter, reply);
  if (!turn) return;
  const place = await noticePlace(from);
  if (!place) return void (await turn.untell());
  const text = `${turn.by.includes("guest") ? "A guest reported what the host answered them" : "A host reported a letter they were sent"}, about this letter:\n${SITE_URL}/c/${letter}\n\nTo read it, or to delete it: scripts/reports.mjs (read-reply ${letter} ${reply}, delete-reply ${letter} ${reply}).${place.last ? LAST : ""}`;
  if ((await p.send({ key: `reply-report/${letter}/${reply}`, to, from: FROM(), subject: `Reply reported: ${letter}`, text, html: `<p>${esc(text).replaceAll("\n", "<br>")}</p>` })) === "full") await shutDay();
}
const LAST = "\n\nThis is the last notice today. There may be more: scripts/reports.mjs lists them all.";
/** A place among the notices of the day, for this connection. `last`: there are no more after it. Null: none left. */
async function noticePlace(from: string): Promise<{ last: boolean } | null> {
  let ok = false, last = false;
  await update<Tally>(dayPath(), (now) => {
    const n = now?.notices ?? 0, theirs = now?.[`nf:${from}`] ?? 0;
    last = n + 1 === NOTICES;
    ok = n < NOTICES && theirs < NOTICES_FROM_ONE && !now?.shut && (now?.all ?? 0) < dailyCap();
    return ok ? { ...now, notices: n + 1, [`nf:${from}`]: theirs + 1, all: (now?.all ?? 0) + 1 } : null;
  });
  return ok ? { last } : null;
}

/* ───────────── Sending ───────────── */

/** Always us, and only us: whatever a host calls themselves is inside the email, never in who it comes from. */
const FROM = () => ({ name: "Magic Envelope", address: fromAddress() });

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

/** The code that proves an address. `kind` says which part of the day it comes out of. */
export async function sendCode(address: string, code: string, lang: Lang, ip: string, kind: "send" | "enter" | "known"): Promise<"sent" | "unreachable" | "full" | "failed"> {
  const p = provider(), person = personOf(address);
  if (!p) return "failed";
  let who: Asker = { kind, ip: ipId(ip) };
  let place = (await reserve(who, [person]))[0];
  // the part of browsers that already got in is used up: they can still take one of the others
  if (!place && kind === "known") place = (await reserve((who = { ...who, kind: "enter" }), [person]))[0];
  if (!place) return "full";
  const r = await p.send({
    key: `code/${keyed("mail", `${address}:${code}:${Date.now()}`)}`, to: address, from: FROM(),
    ...codeEmail({ code, lang, purpose: kind === "send" ? "send" : "account", stop: stopLink(person, lang) }), headers: headersFor(person),
  });
  if (r !== "sent") await refund(who, [person]);
  if (r === "full") await shutDay();
  return r === "sent" ? "sent" : r === "bad" ? "unreachable" : r === "full" ? "full" : "failed";
}

/**
 * Somebody answered their letter (`to: "owner"`), or the owner answered a guest's (`to: "guest"`). Same opt-out and daily
 * limits as everything else; if it can't go, nothing is lost.
 */
export async function sendNotice(address: string, about: { title: string; lang: Lang; link: string; to?: "owner" | "guest" }, ip: string): Promise<boolean> {
  const p = provider(), person = personOf(address);
  if (!p || (await stopped(person))) return false;
  const who: Asker = { kind: "notice", ip: ipId(ip) };
  if (!(await reserve(who, [person]))[0]) return false;
  const r = await p.send({
    key: `notice/${keyed("mail", `${about.link}:${Date.now()}`)}`, to: address, from: FROM(),
    ...noticeEmail({ ...about, stop: stopLink(person, about.lang) }), headers: headersFor(person),
  }).catch((): Sent => "failed");
  if (r !== "sent") await refund(who, [person]);
  if (r === "full") await shutDay();
  return r === "sent";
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
    const next: Ledger = { ...now, guests: { ...now?.guests }, ...(hasSecret() ? { host: seal(host.address, hostWhere(id)) } : {}) }, t = Date.now();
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

  const who: Asker = { kind: "guest", host: by, card: id, ip: ipId(ip) };
  const results = new Map<string, Sent | "later">(mine.map((j) => [j.guest.id, "failed"]));
  let full = false;
  try {
    const ok = await reserve(who, mine.map((j) => j.person));
    mine.forEach((j, i) => { if (!ok[i]) results.set(j.guest.id, "later"); });
    const going = mine.filter((_, i) => ok[i]);
    await each(going, async (j) => {
      if (full) { results.set(j.guest.id, "full"); return; }
      const mail: Mail = {
        key: j.key, to: j.email, from: FROM(), replyTo: host.address,
        ...guestEmail({ card, guest: j.guest.name, host: host.name, address: host.address, kind, link: `${SITE_URL}/c/${id}?g=${j.guest.id}`, stop: stopLink(j.person, card.lang),
          report: `${SITE_URL}/report?t=${reportToken({ letter: id, guest: j.guest.id, host: by })}&l=${card.lang}`, asks: asksRsvp(card) }),
        headers: headersFor(j.person), tags: { letter: id, guest: j.guest.id, host: by },
      };
      const r = await p!.send(mail).catch((): Sent => "failed");
      if (r === "full") full = true;
      results.set(j.guest.id, r);
    });
    await refund(who, going.filter((j) => !["sent", "busy"].includes(results.get(j.guest.id)!)).map((j) => j.person));
    if (full) await shutDay();
  } finally {
    // whatever happened above, nobody is left as "sending"
    await update<Ledger>(ledgerPath(id), (now) => {
      const next: Ledger = { ...now, guests: { ...now?.guests } }, t = Date.now();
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
    if (!(await exists(id))) await remove([ledgerPath(id)]); // deleted while these were going out
  }
  for (const j of mine) {
    const r = results.get(j.guest.id)!;
    out.set(j.guest.id, r === "bad" ? "unreachable" : r === "full" ? "later" : r);
  }
  return Object.fromEntries(out);
}

const hostWhere = (id: string) => `host/${id}`;
/** The address the host last sent invitations from, if they did. Only to tell them somebody wrote back. */
export async function hostAddress(id: string): Promise<string | null> {
  const sealed = (await read<Ledger>(ledgerPath(id)))?.host;
  try { return sealed ? unseal(sealed, hostWhere(id)) : null; } catch { return null; }
}

/** For the owner: who was written to and when. No addresses: there are none to give. */
export async function sentStatus(id: string) {
  const l = await read<Ledger>(ledgerPath(id));
  return Object.entries(l?.guests ?? {}).map(([k, e]) => ({ id: k.slice(2), state: e.state, at: e.at, invited: e.invited, reminded: e.reminded }));
}

/** How many more emails this host can send today from here. */
export async function leftToday(who: { address?: string; id: string; ip: string }) {
  return left((await read<Tally>(dayPath())) ?? {}, { kind: "guest", host: who.address ? hostId(who.address) : undefined, card: who.id, ip: ipId(who.ip) }, dailyCap(), hasGoogle());
}
