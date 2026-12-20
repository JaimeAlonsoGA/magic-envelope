import "server-only";
import { BookData, EMPTY_BOOK } from "../people-book";
import { seal, unseal } from "./crypto.server";
import { db } from "./db.server";

/**
 * An account's people, encrypted in one row. Like letters, saving says which version it started from: if another
 * device saved since, nothing is written and the answer brings what there is, to be put together and sent again.
 */
const where = (account: string) => `${account}/people`;

export async function readBook(account: string): Promise<{ v: number; book: BookData }> {
  const [row] = await (await db()).query<{ version: number; data: string }>("select version, data from people where account_id = $1", [account]);
  if (!row) return { v: 0, book: EMPTY_BOOK };
  const book = BookData.safeParse(JSON.parse(unseal(row.data, where(account))));
  return { v: row.version, book: book.success ? book.data : EMPTY_BOOK };
}

export async function saveBook(account: string, base: number, book: BookData): Promise<{ v: number } | { error: "changed"; v: number; book: BookData }> {
  const data = seal(JSON.stringify(book), where(account));
  const { query } = await db();
  const rows = base === 0
    ? await query<{ version: number }>("insert into people (account_id, data) select $1, $2 from account where id = $1 and deleting_at is null on conflict (account_id) do nothing returning version", [account, data])
    : await query<{ version: number }>("update people set data = $2, version = version + 1, updated_at = now() where account_id = $1 and version = $3 returning version", [account, data, base]);
  if (rows[0]) return { v: rows[0].version };
  return { error: "changed", ...(await readBook(account)) };
}
