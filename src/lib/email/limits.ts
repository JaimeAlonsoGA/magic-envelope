/**
 * How many emails may leave in a day. One tally per UTC day holds every count, so a single atomic write
 * checks all the limits at once and two requests can't both take the last place.
 */
export type Tally = Record<string, number>;

/** One person is never written to more than this in a day, whoever asks. */
export const PER_RECIPIENT = 4;

/** Everything follows from the provider's daily cap: no single host, invitation or connection can use it all. */
export function caps(daily: number) {
  const share = Math.max(1, Math.min(300, Math.floor(daily * 0.6)));
  return { all: daily, host: share, card: share, ip: Math.max(1, Math.min(400, Math.floor(daily * 0.8))) };
}

export type Asker = { host?: string; card?: string; ip: string };
const keysOf = (who: Asker, daily: number): [string, number][] => {
  const c = caps(daily);
  return [["all", c.all], [`i:${who.ip}`, c.ip], ...(who.host ? [[`h:${who.host}`, c.host] as [string, number]] : []), ...(who.card ? [[`c:${who.card}`, c.card] as [string, number]] : [])];
};

/** How many more this asker can send today. */
export const left = (tally: Tally, who: Asker, daily: number) =>
  Math.max(0, Math.min(...keysOf(who, daily).map(([k, max]) => max - (tally[k] ?? 0))));

/** Takes a place for each recipient that fits, in order. `ok[i]` says whether recipient i got one. */
export function take(tally: Tally, who: Asker, recipients: string[], daily: number): { tally: Tally; ok: boolean[] } {
  const next = { ...tally }, keys = keysOf(who, daily);
  const ok = recipients.map((r) => {
    const all: [string, number][] = [...keys, [`r:${r}`, PER_RECIPIENT]];
    if (all.some(([k, max]) => (next[k] ?? 0) >= max)) return false;
    for (const [k] of all) next[k] = (next[k] ?? 0) + 1;
    return true;
  });
  return { tally: next, ok };
}

/** Gives back the places of emails that never left. */
export function give(tally: Tally, who: Asker, recipients: string[], daily: number): Tally {
  const next = { ...tally };
  for (const r of recipients) for (const k of [...keysOf(who, daily).map(([x]) => x), `r:${r}`]) next[k] = Math.max(0, (next[k] ?? 0) - 1);
  return next;
}
