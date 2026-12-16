import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

/**
 * Runs the .sql files that haven't run yet, in order, each whole or not at all. `exec` runs a script of several
 * statements on one connection. Used by scripts/migrate.mjs and by the embedded database of development and tests.
 * @param {(sql: string) => Promise<{ rows: Record<string, unknown>[] }>} exec
 * @param {string} dir
 * @returns {Promise<string[]>} the names of the ones it ran
 */
export async function migrate(exec, dir) {
  await exec("create table if not exists migration (name text primary key, at timestamptz not null default now())");
  const done = new Set((await exec("select name from migration")).rows.map((r) => r.name));
  const ran = [];
  for (const file of (await readdir(dir)).filter((f) => /^\d{4}_\w+\.sql$/.test(f)).sort()) {
    const name = file.replace(/\.sql$/, "");
    if (done.has(name)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    await exec("begin");
    try {
      await exec(sql);
      await exec(`insert into migration (name) values ('${name}')`);
      await exec("commit");
    } catch (e) {
      await exec("rollback");
      throw e;
    }
    ran.push(name);
  }
  return ran;
}
