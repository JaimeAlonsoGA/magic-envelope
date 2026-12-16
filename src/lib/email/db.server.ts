import "server-only";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { BlobPreconditionFailedError, del, get, list, put } from "@vercel/blob";

/**
 * Small JSON records that several requests may change at once (limits, codes, what was sent). Same store as
 * the letters (lib/store.server.ts): Vercel Blob, or .data/ without one. Every change is a compare-and-set:
 * if someone else wrote in between, it is worked out again from what they left.
 */
const useBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL = path.join(process.cwd(), ".data");
const TRIES = 10;

async function load<T>(name: string): Promise<{ data: T; etag: string } | null> {
  if (useBlob) {
    const r = await get(name, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return { data: JSON.parse(await new Response(r.stream).text()) as T, etag: r.blob.etag };
  }
  try {
    return { data: JSON.parse(await readFile(path.join(LOCAL, name), "utf8")) as T, etag: "" };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export const read = async <T>(name: string): Promise<T | null> => (await load<T>(name))?.data ?? null;

/** One process serves a local store, so a queue per record is enough there. */
const queue = new Map<string, Promise<unknown>>();
function inTurn<R>(name: string, work: () => Promise<R>): Promise<R> {
  const next = (queue.get(name) ?? Promise.resolve()).then(work, work);
  const done = next.catch(() => {}).finally(() => { if (queue.get(name) === done) queue.delete(name); });
  queue.set(name, done);
  return next;
}

/**
 * Change a record from what it is right now (null: there is none). `change` may run more than once, so it
 * must not have effects of its own. Returning null leaves everything as it was.
 */
export async function update<T>(name: string, change: (now: T | null) => T | null): Promise<T | null> {
  if (!useBlob) return inTurn(name, async () => {
    const now = (await load<T>(name))?.data ?? null;
    const next = change(now);
    if (next === null) return now;
    const file = path.join(LOCAL, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(next));
    await rename(`${file}.tmp`, file);
    return next;
  });
  for (let i = 0; i < TRIES; i++) {
    const was = await load<T>(name);
    const next = change(was?.data ?? null);
    if (next === null) return was?.data ?? null;
    try {
      await put(name, JSON.stringify(next), {
        access: "private", contentType: "application/json", addRandomSuffix: false,
        ...(was ? { ifMatch: was.etag, allowOverwrite: true } : { allowOverwrite: false }),
      });
      return next;
    } catch (e) {
      // created by someone else since we looked: the store has no error of its own for that
      const raced = e instanceof BlobPreconditionFailedError || (!was && (await load<T>(name)) !== null);
      if (!raced) throw e;
      await new Promise((ok) => setTimeout(ok, 30 + Math.random() * 120 * (i + 1)));
    }
  }
  throw new Error("busy record");
}

export async function remove(names: string[]) {
  if (!names.length) return;
  if (useBlob) await del(names);
  else await Promise.all(names.map((n) => rm(path.join(LOCAL, n), { force: true })));
}

export async function names(prefix: string): Promise<{ name: string; at: number }[]> {
  if (useBlob) {
    const out: { name: string; at: number }[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      out.push(...page.blobs.map((b) => ({ name: b.pathname, at: b.uploadedAt.getTime() })));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return out;
  }
  const files = await readdir(path.join(LOCAL, prefix)).catch(() => [] as string[]);
  return Promise.all(files.map(async (f) => ({ name: `${prefix}${f}`, at: (await stat(path.join(LOCAL, prefix, f)).catch(() => null))?.mtimeMs ?? Date.now() })));
}
