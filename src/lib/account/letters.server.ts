import "server-only";
import { dropCopies, copiesOf, deleteCard, dropImages, imagesOf, letterVersion, loadCardForEdit, lockCard, OWNER, readCopy, saveCopy } from "../store.server";
import { seal, unseal } from "./crypto.server";
import { db } from "./db.server";
import { complain } from "./http.server";
import { Doc, People, type Content, type Saved, type SaveError } from "./letters";

/**
 * The letters of an account. The row says who owns it, its version and where its working copy is; the copy is in
 * Blob, and guests are encrypted in the row. Every query names the account: an id alone opens nothing.
 *
 * The version decides between two devices. Saving says which version it started from; if that is no longer the
 * last one nothing is written, and the answer brings what there is, so the device can put them together.
 */
const MAX_LETTERS = 1000;
type Row = { id: string; version: number; published_id: string | null; locked: boolean; doc: string; images: string[]; people: string };
const COLS = "id, version, published_id, locked, doc, images, people";
const seat = (account: string, id: string) => `${account}/${id}/people`;

async function open(account: string, row: Row): Promise<Saved | null> {
  const doc = await readCopy(row.doc);
  if (!doc) return null;
  return {
    ...(doc as Doc_), ...(JSON.parse(unseal(row.people, seat(account, row.id))) as object),
    id: row.id, v: row.version, locked: row.locked, publishedId: row.published_id ?? undefined,
  } as Saved;
}
type Doc_ = ReturnType<typeof Doc.parse>;

async function get(account: string, id: string): Promise<Saved | null> {
  const { query } = await db();
  // a save between the two reads takes the old copy away: look again
  for (let i = 0; i < 3; i++) {
    const [row] = await query<Row>(`select ${COLS} from letter where account_id = $1 and id = $2`, [account, id]);
    if (!row) return null;
    const letter = await open(account, row);
    if (letter) return letter;
  }
  throw new Error("missing copy");
}

/** Everything this browser doesn't have as it is now, a few at a time, and which of its own no longer exist. */
export async function changesSince(account: string, known: Record<string, number>): Promise<{ letters: Saved[]; gone: string[]; more: boolean }> {
  const rows = await (await db()).query<{ id: string; version: number }>("select id, version from letter where account_id = $1 order by updated_at desc", [account]);
  const here = new Set(rows.map((r) => r.id));
  const letters: Saved[] = [], fresh = rows.filter((r) => known[r.id] !== r.version);
  let size = 0, more = false;
  for (let i = 0; i < fresh.length && !more; i += 8) {
    const got = await Promise.all(fresh.slice(i, i + 8).map((r) => get(account, r.id).catch((e) => { complain("read", e); return null; })));
    for (const l of got) if (l) { letters.push(l); size += JSON.stringify(l).length; }
    more = size > 1_500_000 && i + 8 < fresh.length; // functions answer with 4.5 MB at most
  }
  return { letters, gone: Object.keys(known).filter((id) => !here.has(id)), more };
}

/**
 * Saves a letter. `base`: the version it started from, 0 if it's new here. A link joins the account the first time
 * it comes with its key; from then on the row is the proof, and the key isn't kept.
 */
export async function save(account: string, id: string, base: number, c: Content, key: string): Promise<{ v: number; locked: boolean } | { error: SaveError; letter?: Saved }> {
  const { query } = await db();
  if (c.publishedId) {
    const [owner] = await query<{ account_id: string; id: string }>("select account_id, id from letter where published_id = $1", [c.publishedId]);
    if (owner && (owner.account_id !== account || owner.id !== id)) {
      // the same link twice in one account: this browser had it on its own
      const mine = owner.account_id === account ? await get(account, owner.id) : null;
      return mine ? { error: "changed", letter: mine } : { error: "other" };
    }
    if (!owner && !(await loadCardForEdit(c.publishedId, key))) return { error: (await letterVersion(c.publishedId)) === null ? "dead" : "other" };
  }
  const images = imagesOf(c.card), people = seal(JSON.stringify(People.parse(c)), seat(account, id));
  const doc = await saveCopy(account, id, Doc.parse(c));
  let old: string | undefined, done: { version: number; locked: boolean } | undefined;
  try {
    if (base === 0) {
      [done] = await query<{ version: number; locked: boolean }>(
        `insert into letter (account_id, id, published_id, doc, images, people)
         select $1, $2, $3, $4, $5, $6 from account where id = $1 and deleting_at is null and (select count(*) from letter where account_id = $1) < ${MAX_LETTERS}
         on conflict (account_id, id) do nothing returning version, locked`, [account, id, c.publishedId ?? null, doc, images, people]);
    } else {
      const [was] = await query<{ doc: string }>("select doc from letter where account_id = $1 and id = $2 and version = $3", [account, id, base]);
      old = was?.doc;
      // once it has a link, it's that one
      [done] = await query<{ version: number; locked: boolean }>(
        `update letter set version = version + 1, published_id = coalesce(published_id, $4), doc = $5, images = $6, people = $7, updated_at = now()
         where account_id = $1 and id = $2 and version = $3 and (published_id is null or published_id = $4) returning version, locked`, [account, id, base, c.publishedId ?? null, doc, images, people]);
    }
  } catch (e) {
    await dropCopies([doc]).catch(() => {});
    if ((e as { code?: string }).code === "23505") return { error: "other" }; // somebody saved that link a moment ago
    throw e;
  }
  if (done) {
    if (old) await dropCopies([old]).catch((e) => complain("old copy", e));
    return { v: done.version, locked: done.locked };
  }
  await dropCopies([doc]).catch(() => {});
  const now = await get(account, id);
  return now ? { error: "changed", letter: now } : { error: base === 0 ? "full" : "gone" };
}

/** Pictures that another saved letter shows. Whoever receives a letter can name its pictures in one of their own, and deleting that one must not take them away. */
const usedElsewhere = async (images: string[], other: string, params: unknown[]) =>
  (await (await db()).query<{ name: string }>(`select distinct n.name from letter l, unnest(l.images) as n(name) where n.name = any($1) and (${other})`, [images, ...params])).map((r) => r.name);

/** Deletes a letter for good: its link, its guests, its replies and the pictures no other letter uses. */
export async function remove(account: string, id: string) {
  const { query } = await db();
  const [row] = await query<Row>(`select ${COLS} from letter where account_id = $1 and id = $2`, [account, id]);
  if (!row) return;
  const keep = await usedElsewhere(row.images, "l.account_id <> $2 or l.id <> $3", [account, id]);
  // the row goes last: if anything fails, asking again finishes it
  if (row.published_id) await deleteCard(row.published_id, OWNER, keep);
  await dropImages(row.images.filter((n) => !keep.includes(n)));
  await dropCopies([row.doc]);
  await query("delete from letter where account_id = $1 and id = $2", [account, id]);
}

/** Turns off every edit link of a letter. Only the account opens it from now on. */
export async function lock(account: string, id: string): Promise<{ v: number } | null> {
  const { query } = await db();
  const [row] = await query<{ published_id: string }>("select published_id from letter where account_id = $1 and id = $2 and published_id is not null", [account, id]);
  if (!row) return null;
  await lockCard(row.published_id);
  const [done] = await query<{ version: number }>("update letter set locked = true, version = version + 1, updated_at = now() where account_id = $1 and id = $2 returning version", [account, id]);
  return done ? { v: done.version } : null;
}

/**
 * Deletes everything of an account. It is closed first, so nothing new comes in, and its row goes last: if it
 * stops halfway, `finishDeletions` goes on from where it was.
 */
export async function removeAccount(account: string) {
  const d = await db();
  await d.query("update account set deleting_at = coalesce(deleting_at, now()) where id = $1", [account]);
  const rows = await d.query<{ published_id: string | null; images: string[] }>("select published_id, images from letter where account_id = $1", [account]);
  const keep = await usedElsewhere(rows.flatMap((r) => r.images), "l.account_id <> $2", [account]);
  for (const r of rows) {
    if (r.published_id) await deleteCard(r.published_id, OWNER, keep);
    await dropImages(r.images.filter((n) => !keep.includes(n)));
  }
  await dropCopies(await copiesOf(account));
  await d.tx(async (q) => {
    await q("insert into gone (account_id) values ($1) on conflict do nothing", [account]);
    await q("delete from account where id = $1", [account]);
  });
}

/** Deletions that stopped halfway, and what has expired. Runs after some requests; nobody waits for it. */
export async function tidy() {
  const { query } = await db();
  await query("delete from challenge where expires_at < now()");
  await query("delete from session where seen_at < now() - interval '90 days' or created_at < now() - interval '365 days'");
  await query("delete from gone where at < now() - interval '400 days'");
  for (const a of await query<{ id: string }>("select id from account where deleting_at < now() - interval '5 minutes' limit 5")) await removeAccount(a.id);
}
