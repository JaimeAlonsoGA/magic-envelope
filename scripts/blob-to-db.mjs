// Copies every file of the old Vercel Blob store into Postgres (table `object`), under the same names, so the
// letters, answers, replies and pictures from before keep working. Only works while Vercel lets the store be read.
// What is in Postgres already stays as it is: run it again as often as you like. Prints counts only.
//
//   vercel env pull .env.production.local --environment=production   (it must have BLOB_READ_WRITE_TOKEN and DATABASE_URL)
//   node --env-file=.env.production.local scripts/blob-to-db.mjs
//
// Costs the Blob store one listing per 1000 files and one read per file: about 1 + 103 operations today.
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

/**
 * `blob`: { list, get } of @vercel/blob. `query(sql, params)`: rows of the Postgres to copy into.
 * Returns how many files there were, how many were copied and how many were there already.
 */
export async function copyAll(blob, query, log = () => {}) {
  await query(`create table if not exists object (
    name text collate "C" primary key, body bytea not null, type text not null default 'application/octet-stream',
    etag text not null, at timestamptz not null default now())`);
  const out = { files: 0, copied: 0, there: 0 };
  let cursor;
  do {
    const page = await blob.list({ cursor, limit: 1000 });
    for (const b of page.blobs) {
      out.files++;
      if ((await query("select 1 from object where name = $1", [b.pathname])).length) { out.there++; continue; }
      const r = await blob.get(b.pathname, { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) { log(`not read: ${b.pathname}`); continue; }
      const body = Buffer.from(await new Response(r.stream).arrayBuffer());
      const type = r.blob.contentType ?? "application/octet-stream";
      const done = await query("insert into object (name, body, type, etag, at) values ($1, $2, $3, $4, $5) on conflict (name) do nothing returning name", [b.pathname, body, type, randomUUID(), b.uploadedAt]);
      if (done.length) out.copied++; else out.there++;
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!process.env.BLOB_READ_WRITE_TOKEN || !url || url === "local") {
    console.error("Needs BLOB_READ_WRITE_TOKEN and DATABASE_URL: run with --env-file (see the top of this file).");
    process.exit(1);
  }
  const [{ list, get }, { default: pg }] = await Promise.all([import("@vercel/blob"), import("pg")]);
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    console.log(await copyAll({ list, get }, async (sql, params) => (await client.query(sql, params)).rows, console.error));
  } finally {
    await client.end();
  }
}
