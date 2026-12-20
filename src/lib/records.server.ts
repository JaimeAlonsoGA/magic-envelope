import "server-only";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { deleteObjects, listObjects, readObject, storeKind, writeObject } from "./objects.server";

/**
 * JSON records that several requests may change at once: letters, which letters use a picture, limits,
 * codes, what was sent. Same store as everything else (objects.server.ts: Postgres or Vercel Blob, or .data/ without one). Every change and every removal is a
 * compare-and-set: if someone else wrote in between, it is worked out again from what they left.
 */
const remote = storeKind() !== "files";
const LOCAL = path.join(process.cwd(), ".data");
const TRIES = 12;

async function load<T>(name: string): Promise<{ data: T; etag: string } | null> {
  if (remote) {
    const r = await readObject(name);
    return r && { data: JSON.parse(Buffer.from(r.bytes).toString("utf8")) as T, etag: r.etag };
  }
  try {
    return { data: JSON.parse(await readFile(path.join(LOCAL, name), "utf8")) as T, etag: "" };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

export const read = async <T>(name: string): Promise<T | null> => (await load<T>(name))?.data ?? null;

/** One process serves a local store, so a queue per record is enough there. Global: routes may each load their own copy of this file. */
const queue = ((globalThis as { __meQueue?: Map<string, Promise<unknown>> }).__meQueue ??= new Map());
function inTurn<R>(name: string, work: () => Promise<R>): Promise<R> {
  const next: Promise<R> = (queue.get(name) ?? Promise.resolve()).then(work, work);
  const done: Promise<unknown> = next.catch(() => {}).finally(() => { if (queue.get(name) === done) queue.delete(name); });
  queue.set(name, done);
  return next;
}

/** Run one conditional write until it goes through. An error only counts as a race when the record really changed. */
async function settle<T, R>(name: string, attempt: (was: { data: T; etag: string } | null) => Promise<R>): Promise<R> {
  for (let i = 0; i < TRIES; i++) {
    const was = await load<T>(name);
    try {
      return await attempt(was);
    } catch (e) {
      if ((await load<T>(name))?.etag === was?.etag) throw e;
      await new Promise((ok) => setTimeout(ok, 20 + Math.random() * 80 * (i + 1)));
    }
  }
  throw new Error("busy record");
}

/**
 * Change a record from what it is right now (null: there is none). `change` may run more than once, so it
 * must not have effects of its own. Returning null leaves everything as it was.
 * Returns what was written, or null when nothing was.
 */
export async function update<T>(name: string, change: (now: T | null) => T | null): Promise<T | null> {
  if (!remote) return inTurn(name, async () => {
    const next = change((await load<T>(name))?.data ?? null);
    if (next === null) return null;
    const file = path.join(LOCAL, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(next));
    await rename(`${file}.tmp`, file);
    return next;
  });
  return settle<T, T | null>(name, async (was) => {
    const next = change(was?.data ?? null);
    if (next === null) return null;
    await writeObject(name, JSON.stringify(next), { type: "application/json", ifMatch: was?.etag });
    return next;
  });
}

/** Remove a record if `ok` with what it holds right now. Returns what was removed, or null when nothing was. */
export async function take<T>(name: string, ok: (now: T) => boolean): Promise<T | null> {
  if (!remote) return inTurn(name, async () => {
    const was = await load<T>(name);
    if (!was || !ok(was.data)) return null;
    await rm(path.join(LOCAL, name), { force: true });
    return was.data;
  });
  return settle<T, T | null>(name, async (was) => {
    if (!was || !ok(was.data)) return null;
    await deleteObjects(name, { ifMatch: was.etag });
    return was.data;
  });
}

/** For what nobody changes: files written once, or whose owner is already gone. Anything else is `take`n. */
export async function remove(names: string[]) {
  if (!names.length) return;
  if (remote) await deleteObjects(names);
  else await Promise.all(names.map((n) => rm(path.join(LOCAL, n), { force: true })));
}

export async function names(prefix: string): Promise<{ name: string; at: number }[]> {
  if (remote) return listObjects(prefix);
  const files = await readdir(path.join(LOCAL, prefix)).catch(() => [] as string[]);
  // a file can go between listing the folder and looking at it
  const found = await Promise.all(files.map(async (f) => ({ name: `${prefix}${f}`, at: (await stat(path.join(LOCAL, prefix, f)).catch(() => null))?.mtimeMs })));
  return found.filter((f): f is { name: string; at: number } => f.at !== undefined && !f.name.endsWith(".tmp"));
}
