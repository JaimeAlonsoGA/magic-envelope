import "server-only";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { db, hasDatabase, type Query } from "./account/db.server";

/**
 * Where the files of the site live when they don't live in .data/ (records.server.ts and store.server.ts keep that
 * part themselves). Every file has a name such as cards/<id>.json or img/<name>.png, and an etag that changes
 * with every write, so a change can be made only if nobody wrote in between.
 * - "blob": a Vercel Blob store (BLOB_READ_WRITE_TOKEN, or Vercel OIDC + BLOB_STORE_ID). What it was until December 2026.
 * - "db": the Postgres of accounts (DATABASE_URL), table `object`. With STORE=db (even with a Blob token), or on Vercel without a token.
 * - "files": .data/ on this computer, for development and tests. On Vercel with neither (a preview: DATABASE_URL is
 *   Production only), the function's own temporary folder, as only that can be written there: what a preview saves
 *   works while that instance lives and is never shared with anything else.
 * STORE=files keeps a computer on .data/ even with a database.
 */
export type StoreKind = "blob" | "db" | "files";
export function storeKind(): StoreKind {
  if (process.env.STORE === "files") return "files";
  if (process.env.STORE === "db" && hasDatabase()) return "db";
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return "blob";
  if (process.env.VERCEL && hasDatabase()) return "db";
  return "files";
}

/** Where "files" are. */
export const LOCAL_DIR = process.env.VERCEL ? path.join(tmpdir(), "magic-envelope") : path.join(process.cwd(), ".data");

/** The same as migrations/0004_objects.sql, so a database that was never migrated works from its first request. */
const TABLE = `create table if not exists object (
  name text collate "C" primary key,
  body bytea not null,
  type text not null default 'application/octet-stream',
  etag text not null,
  at timestamptz not null default now()
)`;
const shared = globalThis as unknown as { objectTable?: Promise<void> };
async function sql(): Promise<Query> {
  const { query } = await db();
  // stored as it comes (pictures and videos are compressed already), so a part of one is read without the rest
  shared.objectTable ??= query(TABLE).then(() => query("alter table object alter column body set storage external")).then(() => {}, (e) => { shared.objectTable = undefined; throw e; });
  await shared.objectTable;
  return query;
}

/** A write that found something other than it was told to expect. */
export class ChangedError extends Error {}

export async function readObject(name: string): Promise<{ bytes: Uint8Array; etag: string } | null> {
  if (storeKind() === "blob") {
    const r = await get(name, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return { bytes: new Uint8Array(await new Response(r.stream).arrayBuffer()), etag: r.blob.etag.replace(/^W\//, "") }; // a compressed answer marks it as weak
  }
  const [row] = await (await sql())<{ body: Uint8Array; etag: string }>("select body, etag from object where name = $1", [name]);
  return row ? { bytes: row.body, etag: row.etag } : null;
}

/** How many bytes a file has, without reading it. Null when there is no such file. */
export async function objectSize(name: string): Promise<number | null> {
  if (storeKind() === "blob") return (await readObject(name))?.bytes.byteLength ?? null;
  const [row] = await (await sql())<{ size: number }>("select octet_length(body) as size from object where name = $1", [name]);
  return row ? Number(row.size) : null;
}

/** `length` bytes of a file from `start`: a video asked for in pieces (Safari) costs only the piece. */
export async function readObjectPart(name: string, start: number, length: number): Promise<Uint8Array | null> {
  if (storeKind() === "blob") return (await readObject(name))?.bytes.slice(start, start + length) ?? null;
  const [row] = await (await sql())<{ part: Uint8Array }>("select substring(body from $2 for $3) as part from object where name = $1", [name, start + 1, length]);
  return row?.part ?? null;
}

const bytesOf = async (body: string | Uint8Array | Blob) =>
  typeof body === "string" ? Buffer.from(body) : body instanceof Blob ? Buffer.from(await body.arrayBuffer()) : Buffer.from(body.buffer, body.byteOffset, body.byteLength);

/**
 * Write a file. `ifMatch`: only over the version with this etag. Otherwise `overwrite` says whether one already there is
 * replaced (true) or makes this fail (false). Throws ChangedError when the condition isn't met.
 */
export async function writeObject(name: string, body: string | Uint8Array | Blob, { type, ifMatch, overwrite = false }: { type: string; ifMatch?: string; overwrite?: boolean }) {
  if (storeKind() === "blob") {
    await put(name, typeof body === "string" || body instanceof Blob ? body : Buffer.from(body), {
      access: "private", contentType: type, addRandomSuffix: false, ...(ifMatch ? { ifMatch, allowOverwrite: true } : { allowOverwrite: overwrite }),
    });
    return;
  }
  const q = await sql(), data = await bytesOf(body), etag = randomUUID();
  const done = ifMatch
    ? await q("update object set body = $2, type = $3, etag = $4, at = now() where name = $1 and etag = $5 returning name", [name, data, type, etag, ifMatch])
    : overwrite
      ? await q("insert into object (name, body, type, etag) values ($1, $2, $3, $4) on conflict (name) do update set body = excluded.body, type = excluded.type, etag = excluded.etag, at = now() returning name", [name, data, type, etag])
      : await q("insert into object (name, body, type, etag) values ($1, $2, $3, $4) on conflict (name) do nothing returning name", [name, data, type, etag]);
  if (!done.length) throw new ChangedError(ifMatch ? `${name} changed` : `${name} is already there`);
}

/** Remove one file only if it is still the version `ifMatch` (ChangedError if not), or any number of them as they are. */
export async function deleteObjects(names: string | string[], { ifMatch }: { ifMatch?: string } = {}) {
  if (storeKind() === "blob") {
    for (let i = 0, all = [names].flat(); i < all.length; i += 500) await del(ifMatch ? all[i] : all.slice(i, i + 500), ifMatch ? { ifMatch } : undefined);
    return;
  }
  const q = await sql();
  if (!ifMatch) return void (await q("delete from object where name = any($1::text[])", [[names].flat()]));
  if (!(await q("delete from object where name = $1 and etag = $2 returning name", [names, ifMatch])).length) throw new ChangedError(`${names} changed`);
}

/** Every file whose name starts with `prefix`, and when it was written. */
export async function listObjects(prefix: string): Promise<{ name: string; at: number }[]> {
  if (storeKind() === "blob") {
    const out: { name: string; at: number }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      out.push(...page.blobs.map((b) => ({ name: b.pathname, at: b.uploadedAt.getTime() })));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  }
  // a range on the key, which its index answers ("C": byte by byte); `left` keeps it exact for any name
  const end = prefix ? prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1) : null;
  const rows = await (await sql())<{ name: string; at: Date | string }>(
    end ? "select name, at from object where name >= $1 and name < $2 and left(name, length($1)) = $1 order by name" : "select name, at from object order by name",
    end ? [prefix, end] : [],
  );
  return rows.map((r) => ({ name: r.name, at: new Date(r.at).getTime() }));
}
