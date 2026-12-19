/**
 * What this browser remembers of the account: whose it is, so the screen can say so before asking, and letters
 * deleted while it couldn't tell the server. The session itself is in a cookie that scripts can't read.
 */
export type Me = { tag: string; email: string; /** The session ended by itself: nothing is saved until they sign in again. */ out?: boolean };
const KEY = "me:account", GONE = "me:account-gone";

const listeners = new Set<() => void>();
let cache: Me | null | undefined;

function recall<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") as T | null; } catch { return null; }
}
function keep(key: string, value: unknown) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export const getMe = (): Me | null => (cache === undefined ? (cache = recall<Me>(KEY)) : cache);
export function setMe(me: Me | null) {
  cache = me;
  keep(KEY, me);
  listeners.forEach((l) => l());
}
export function onMe(l: () => void) {
  listeners.add(l);
  const other = (e: StorageEvent) => { if (e.key === KEY) { cache = undefined; l(); } };
  addEventListener("storage", other);
  return () => { listeners.delete(l); removeEventListener("storage", other); };
}

/** The account this browser is signed in to right now, as far as it knows. */
export const activeTag = () => { const me = typeof localStorage === "undefined" ? null : getMe(); return me && !me.out ? me.tag : null; };

type Gone = { as: string; id: string; /** Pictures that other drafts here still show. */ keep?: string[] };
export const forgotten = () => recall<Gone[]>(GONE) ?? [];
export const forget = ({ as, id, keep: pics }: Gone) => keep(GONE, [...forgotten(), { as, id, keep: pics }]);
export function forgot(g: Gone) {
  const left = forgotten().filter((x) => x.as !== g.as || x.id !== g.id);
  keep(GONE, left.length ? left : null);
}
