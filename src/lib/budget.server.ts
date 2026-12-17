import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { names, read, remove, update } from "./records.server";

/**
 * What a day may cost, at most. The limits in ratelimit.server.ts are per connection and live in each server's
 * memory; these totals are in the shared store, so more connections or more servers don't buy more. Each kind has
 * its own, so using one up doesn't stop the others. One connection takes a twentieth of a total at most; previews are
 * asked for by the chats' own servers, so those are shared out by letter instead.
 * UTC days: usage/<day>.json, kept for two.
 */
export const DAILY = {
  /** Letters written by the AI. */
  text: { env: "AI_TEXT_DAILY_CAP", cap: 500 },
  /** Pictures drawn by the AI. */
  picture: { env: "AI_IMAGE_DAILY_CAP", cap: 150 },
  /** Letters drawn as images by the server's browser; a ZIP counts one for each guest. */
  render: { env: "RENDER_DAILY_CAP", cap: 3000 },
  /** Link previews drawn. After these, a link shows the site's own picture. */
  preview: { env: "PREVIEW_DAILY_CAP", cap: 5000 },
} as const;
export type Expense = keyof typeof DAILY;
type Usage = { salt: string; used: Partial<Record<Expense, number>>; by: Record<string, number> };

/** From the environment, whole and not negative; 0 turns it off. Anything else is a typo, not "no limit". */
export function dailyTotal(what: Expense): number {
  const raw = process.env[DAILY[what].env]?.trim();
  return raw && /^\d{1,9}$/.test(raw) ? Number(raw) : DAILY[what].cap;
}
const share = (what: Expense, total: number) => (what === "preview" ? Math.min(200, Math.ceil(total / 25)) : Math.ceil(total / 20));

const dayPath = (at = Date.now()) => `usage/${new Date(at).toISOString().slice(0, 10)}.json`;
/** `who` is a connection, or a letter for previews. Connections are told apart only within the day: the salt goes with the count. */
const mark = (what: Expense, salt: string, who: string) => `${what}:${createHash("sha256").update(`${salt}${who}`).digest("base64url").slice(0, 10)}`;

export type Spent = { back: (n?: number) => Promise<void> };
/**
 * Takes `n` from today's total before spending it. Null: there isn't that much left. `back`: it wasn't spent after all, or not so much.
 * If the count can't be kept, nothing is spent: only a preview goes on anyway, because it costs next to nothing.
 */
export async function spend(what: Expense, from: string, n = 1): Promise<Spent | null> {
  const path = dayPath(), total = dailyTotal(what);
  let ok = false, who = "";
  try {
    await update<Usage>(path, (now) => {
      const u = now ?? { salt: randomBytes(12).toString("base64url"), used: {}, by: {} };
      who = mark(what, u.salt, from);
      const all = (u.used[what] ?? 0) + n, theirs = (u.by[who] ?? 0) + n;
      ok = all <= total && theirs <= share(what, total);
      if (!ok) return null;
      return { ...u, used: { ...u.used, [what]: all }, by: { ...u.by, [who]: theirs } };
    });
  } catch (e) {
    console.error("budget:", what, (e as Error)?.message);
    return what === "preview" ? { back: async () => {} } : null;
  }
  if (!ok) return null;
  return {
    back: async (some = n) => {
      if (some <= 0) return;
      await update<Usage>(path, (u) => (u ? { ...u, used: { ...u.used, [what]: Math.max(0, (u.used[what] ?? 0) - some) }, by: { ...u.by, [who]: Math.max(0, (u.by[who] ?? 0) - some) } } : null))
        .catch((e) => console.error("budget:", what, (e as Error)?.message));
    },
  };
}

/** What was used today, for whoever looks after this (scripts/reports.mjs). */
export const usedToday = async () => (await read<Usage>(dayPath()))?.used ?? {};

/** Seconds until the next UTC day, when every total starts again. */
export const untilTomorrow = (now = Date.now()) => Math.ceil((Math.ceil((now + 1) / 86_400_000) * 86_400_000 - now) / 1000);

export async function sweepUsage() {
  const keep = [dayPath(), dayPath(Date.now() - 86_400_000)];
  await remove((await names("usage/")).map((n) => n.name).filter((n) => !keep.includes(n)));
}
