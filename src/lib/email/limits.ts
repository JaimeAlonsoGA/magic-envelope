/**
 * How many emails may leave in a day. One tally per UTC day holds every count, so a single atomic write
 * checks all the limits at once and two requests can't both take the last place.
 *
 * The day is split in three parts that can't take from each other: invitations, codes to sign in, and codes to
 * sign in from a browser that already did. However many of one kind somebody asks for, the others still go out.
 */
export type Tally = Record<string, number>;

/**
 * The provider refused one because its own quota is used up. The account is shared, so that can come before our cap.
 * From then on it's as if ours were used up too, until the next day: the provider counts days in UTC, like this.
 */
export const shut = (tally: Tally): Tally => ({ ...tally, shut: 1 });

/** One person is never written to more than this in a day, whoever asks: emails from hosts, and codes to send. */
export const PER_RECIPIENT = 4;
/** "You have a letter", to one owner in a day, however many letters of theirs get answers. */
export const PER_OWNER = 8;
/** Of the codes kept for browsers that already got in, one address takes this many at most: the rest is for others. */
export const PER_KNOWN = 3;

/**
 * Everything follows from the provider's daily cap: no single host, invitation or connection can use it all. Where
 * people can get in with Google few need a code, so half of what codes to sign in had goes to invitations.
 */
export function caps(daily: number, google = false) {
  const known = Math.max(1, Math.floor(daily * (google ? 0.05 : 0.1))), enter = Math.max(1, Math.floor(daily * (google ? 0.1 : 0.2)));
  const guests = Math.max(1, daily - known - enter);
  const share = Math.max(1, Math.min(300, guests, Math.floor(daily * 0.6)));
  return { all: daily, known, enter, guests, host: share, card: share, ip: Math.max(1, Math.min(400, guests)), codes: Math.max(1, Math.floor(daily * 0.15)), notices: Math.max(1, Math.floor(daily * 0.1)), noticeIp: Math.max(2, Math.floor(daily * 0.02)), codeIp: Math.max(3, Math.min(30, Math.floor(enter * 0.3))), knownIp: Math.max(3, Math.min(30, Math.floor(known * 0.3))) };
}

/**
 * guest: an invitation or a reminder. send: the code that proves a host's address. enter: a code to sign in.
 * known: the same, asked from a browser where that address already signed in. notice: somebody answered their letter.
 */
export type Asker = { kind: "guest" | "send" | "enter" | "known" | "notice"; host?: string; card?: string; ip: string };
function keysOf(who: Asker, daily: number, google?: boolean): [string, number][] {
  const c = caps(daily, google);
  if (who.kind === "known") return [["all", c.all], ["known", c.known], [`k:${who.ip}`, c.knownIp]];
  if (who.kind === "enter") return [["all", c.all], ["enter", c.enter], [`e:${who.ip}`, c.codeIp]];
  // strangers set these off: a small part of the invitations', and an end for each network. Not "notices": those are the reports we get (sending.server.ts)
  if (who.kind === "notice") return [["all", c.all], ["guests", c.guests], ["letters", c.notices], [`j:${who.ip}`, c.noticeIp]];
  // inside the part of invitations, and never most of it: hosts already confirmed can go on sending
  if (who.kind === "send") return [["all", c.all], ["guests", c.guests], ["codes", c.codes], [`o:${who.ip}`, c.codeIp]];
  return [["all", c.all], ["guests", c.guests], [`i:${who.ip}`, c.ip], ...(who.host ? [[`h:${who.host}`, c.host] as [string, number]] : []), ...(who.card ? [[`c:${who.card}`, c.card] as [string, number]] : [])];
}
/** What a mailbox gets is counted apart too. For codes to sign in, lib/verify.server.ts counts. */
const boxOf = (who: Asker, r: string): [string, number][] =>
  who.kind === "guest" ? [[`r:${r}`, PER_RECIPIENT]] : who.kind === "send" ? [[`s:${r}`, PER_RECIPIENT]] : who.kind === "known" ? [[`n:${r}`, PER_KNOWN]] : who.kind === "notice" ? [[`b:${r}`, PER_OWNER]] : [];

/** How many more this asker can send today. */
export const left = (tally: Tally, who: Asker, daily: number, google?: boolean) =>
  tally.shut ? 0 : Math.max(0, Math.min(...keysOf(who, daily, google).map(([k, max]) => max - (tally[k] ?? 0))));

/** Takes a place for each recipient that fits, in order. `ok[i]` says whether recipient i got one. */
export function take(tally: Tally, who: Asker, recipients: string[], daily: number, google?: boolean): { tally: Tally; ok: boolean[] } {
  const next = { ...tally }, keys = keysOf(who, daily, google);
  const ok = recipients.map((r) => {
    const all = [...keys, ...boxOf(who, r)];
    if (next.shut || all.some(([k, max]) => (next[k] ?? 0) >= max)) return false;
    for (const [k] of all) next[k] = (next[k] ?? 0) + 1;
    return true;
  });
  return { tally: next, ok };
}

/** Gives back the places of emails that never left. */
export function give(tally: Tally, who: Asker, recipients: string[], daily: number): Tally {
  const next = { ...tally };
  for (const r of recipients) for (const [k] of [...keysOf(who, daily), ...boxOf(who, r)]) next[k] = Math.max(0, (next[k] ?? 0) - 1);
  return next;
}
