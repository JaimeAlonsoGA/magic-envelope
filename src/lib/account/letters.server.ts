import "server-only";
import { picturesOf } from "../pictures";
import { copiesOf, copyHolder, deleteCard, dropCopies, dropLater, holdImages, keepFrom, letterVersion, loadCardForEdit, lockCard, OWNER, readCopy, releaseImage, saveCopy } from "../store.server";
import { seal, unseal } from "./crypto.server";
import { db } from "./db.server";
import { complain } from "./http.server";
import { accountsOn, emailOf } from "./session.server";
import { Doc, People, type Content, type Saved, type SaveError } from "./letters";

/**
 * The letters of an account. The row says who owns it, its version and where its working copy is; the copy is in
 * Blob, and guests are encrypted in the row. Every query names the account: an id alone opens nothing.
 *
 * The version decides between two devices. Saving says which version it started from; if that is no longer the
 * last one nothing is written, and the answer brings what there is, so the device can put them together.
 */
const MAX_LETTERS = 1000;
type Row = { id: string; version: number; published_id: string | null; locked: boolean; doc: string; images: string[]; pics: string[]; people: string };
const COLS = "id, version, published_id, locked, doc, images, pics, people";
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
export async function save(account: string, id: string, base: number, c: Content, key: string, who?: string): Promise<{ v: number; locked: boolean } | { error: SaveError; letter?: Saved }> {
  const { query } = await db();
  let joins = false;
  if (c.publishedId) {
    const [owner] = await query<{ account_id: string; id: string }>("select account_id, id from letter where published_id = $1", [c.publishedId]);
    if (owner && (owner.account_id !== account || owner.id !== id)) {
      // the same link twice in one account: this browser had it on its own
      const mine = owner.account_id === account ? await get(account, owner.id) : null;
      return mine ? { error: "changed", letter: mine } : { error: "other" };
    }
    if (!owner && !(await loadCardForEdit(c.publishedId, key))) return { error: (await letterVersion(c.publishedId)) === null ? "dead" : "other" };
    joins = !owner;
  }
  const images = picturesOf(c.card), people = seal(JSON.stringify(People.parse(c)), seat(account, id));
  const holder = copyHolder(account, id);
  await holdImages(holder, images, who);
  const doc = await saveCopy(account, id, Doc.parse(c));
  const letGo = () => Promise.all([dropCopies([doc]), dropLater(holder, images, { account, id })]); // not saved after all; what it already showed stays
  let old: { doc: string; images: string[]; published_id: string | null } | undefined, done: { version: number; locked: boolean } | undefined;
  try {
    if (base === 0) {
      [done] = await query<{ version: number; locked: boolean }>(
        `insert into letter (account_id, id, published_id, doc, images, pics, people)
         select $1, $2, $3, $4, $5, $5, $6 from account where id = $1 and deleting_at is null and (select count(*) from letter where account_id = $1) < ${MAX_LETTERS}
         on conflict (account_id, id) do nothing returning version, locked`, [account, id, c.publishedId ?? null, doc, images, people]);
    } else {
      [old] = await query<{ doc: string; images: string[]; published_id: string | null }>("select doc, images, published_id from letter where account_id = $1 and id = $2 and version = $3", [account, id, base]);
      // once it has a link, it's that one, unless its page was deleted: a link that is gone never comes back
      const gone = old?.published_id && c.publishedId && old.published_id !== c.publishedId && (await letterVersion(old.published_id)) === null ? old.published_id : null;
      [done] = await query<{ version: number; locked: boolean }>(
        `update letter set version = version + 1, published_id = case when published_id = $8 then $4 else coalesce(published_id, $4) end, locked = locked and published_id is distinct from $8,
           doc = $5, images = $6, pics = array(select distinct unnest(pics || $6::text[])), people = $7, updated_at = now()
         where account_id = $1 and id = $2 and version = $3 and (published_id is null or published_id = $4 or published_id = $8) returning version, locked`, [account, id, base, c.publishedId ?? null, doc, images, people, gone]);
    }
  } catch (e) {
    await letGo().catch(() => {});
    if ((e as { code?: string }).code === "23505") return { error: "other" }; // somebody saved that link a moment ago
    throw e;
  }
  // a new edit link made at this very moment: the key this came with no longer opens it, so it doesn't join
  if (done && joins && !(await loadCardForEdit(c.publishedId!, key).catch(() => null))) {
    await query(base === 0 ? "delete from letter where account_id = $1 and id = $2 and published_id = $3" : "update letter set published_id = null where account_id = $1 and id = $2 and published_id = $3", [account, id, c.publishedId]);
    if (base === 0) await letGo().catch(() => {});
    return { error: "other" };
  }
  if (done) {
    if (old) await Promise.all([dropCopies([old.doc]), dropLater(holder, old.images.filter((n) => !images.includes(n)), { account, id })]).catch((e) => complain("old copy", e));
    return { v: done.version, locked: done.locked };
  }
  await letGo().catch(() => {});
  const now = await get(account, id);
  return now ? { error: "changed", letter: now } : { error: base === 0 ? "full" : "gone" };
}

/** Whether the copy saved in an account shows a picture right now. */
export const copyShows = async ({ account, id }: { account: string; id: string }, name: string) =>
  (await (await db()).query("select 1 from letter where account_id = $1 and id = $2 and $3 = any(images)", [account, id, name])).length > 0;

/** Its link, its guests, its replies, its copy and the pictures no other letter uses. Each step can be done twice. */
async function erase(account: string, row: Pick<Row, "id" | "published_id" | "pics" | "doc">, keep: string[] = [], who?: string) {
  if (row.published_id) await deleteCard(row.published_id, OWNER, keep, who);
  if (keep.length) await keepFrom([copyHolder(account, row.id), ...(row.published_id ? [row.published_id] : [])], keep.filter((n) => row.pics.includes(n)), who);
  for (const n of row.pics) await releaseImage(copyHolder(account, row.id), n);
  await dropCopies([row.doc]);
}

/** Deletes a letter for good. `keep`: pictures that other drafts in that browser (`who`) still show. */
export async function remove(account: string, id: string, keep: string[] = [], who?: string) {
  const { query } = await db();
  // the row goes last, and only as it was: if anything fails or it's saved again meanwhile, asking again finishes it
  for (let i = 0; i < 5; i++) {
    const [row] = await query<Row>(`select ${COLS} from letter where account_id = $1 and id = $2`, [account, id]);
    if (!row) return;
    await erase(account, row, keep, who);
    if ((await query("delete from letter where account_id = $1 and id = $2 and version = $3 returning id", [account, id, row.version])).length) return;
  }
  throw new Error("busy letter");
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
 * stops halfway, `tidy` goes on from where it was.
 */
export async function removeAccount(account: string) {
  const d = await db();
  await d.query("update account set deleting_at = coalesce(deleting_at, now()) where id = $1", [account]);
  // one that fails doesn't stop the rest
  let failed: unknown;
  for (const r of await d.query<Row>(`select ${COLS} from letter where account_id = $1`, [account])) await erase(account, r).catch((e) => { failed = e; });
  if (failed) throw failed;
  await dropCopies(await copiesOf(account));
  await d.tx(async (q) => {
    await q("insert into gone (account_id) values ($1) on conflict do nothing", [account]);
    await q("delete from account where id = $1", [account]);
  });
}

/** The address of whoever saved this letter to their account, if they hold it: one that Google only showed us may be somebody else's by now. Only to write to them about it. */
export async function ownerOf(publishedId: string): Promise<string | null> {
  if (!(await accountsOn())) return null;
  const [a] = await (await db()).query<{ id: string; email: string }>("select a.id, a.email from letter l join account a on a.id = l.account_id where l.published_id = $1 and a.deleting_at is null and a.email_hash is not null", [publishedId]);
  return a ? emailOf(a) : null;
}
/** Its deletion began. It can't be undone, only finished. */
export const closing = async (account: string) => (await (await db()).query("select 1 from account where id = $1 and deleting_at is not null", [account])).length > 0;

/** Deletions that stopped halfway, and what has expired. lib/cleanup.server.ts runs it. */
export async function tidy() {
  const { query } = await db();
  await query("delete from challenge where expires_at < now()");
  await query("delete from session where seen_at < now() - interval '90 days' or created_at < now() - interval '365 days'");
  await query("delete from gone where at < now() - interval '400 days'");
  for (const a of await query<{ id: string }>("select id from account where deleting_at < now() - interval '5 minutes' order by random() limit 5")) await removeAccount(a.id).catch((e) => complain("finish deleting", e));
}
