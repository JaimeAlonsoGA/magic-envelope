import "server-only";
import path from "node:path";
import { attachDatabasePool } from "@vercel/functions";
import { migrate } from "../../../migrations/apply.mjs";

/**
 * The only file that knows which Postgres is behind accounts. DATABASE_URL is any Postgres; "local" is one
 * embedded in this process that writes to .data/pg, for development and tests, never on Vercel. Without it
 * there are no accounts.
 */
export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
export interface Db { query: Query; tx<T>(work: (q: Query) => Promise<T>): Promise<T> }

/** The files in migrations/ that accounts need, and what Google needs besides. */
export type Needs = "0001_accounts" | "0002_google" | "0003_people";

const url = () => process.env.DATABASE_URL ?? "";
const embedded = () => url() === "local" && !process.env.VERCEL;
export const hasDatabase = () => embedded() || /^postgres(ql)?:\/\//.test(url());

async function postgres(): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url(), max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
  // an idle connection that drops must not take the process with it
  pool.on("error", () => console.error("account: a database connection dropped"));
  attachDatabasePool(pool);
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows,
    async tx(work) {
      const c = await pool.connect();
      let broken = false;
      try {
        await c.query("begin");
        const out = await work(async (sql, params) => (await c.query(sql, params)).rows);
        await c.query("commit");
        return out;
      } catch (e) {
        await c.query("rollback").catch(() => { broken = true; });
        throw e;
      } finally {
        c.release(broken);
      }
    },
  };
}

async function inProcess(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdir } = await import("node:fs/promises");
  const dir = path.join(process.cwd(), ".data", "pg");
  await mkdir(dir, { recursive: true });
  const pg = await PGlite.create(dir);
  await migrate(async (sql) => (await pg.exec(sql)).at(-1) as { rows: Record<string, unknown>[] } ?? { rows: [] }, path.join(process.cwd(), "migrations"));
  return {
    query: async <T,>(sql: string, params?: unknown[]) => (await pg.query<T>(sql, params)).rows,
    tx: (work) => pg.transaction((t) => work(async <T,>(sql: string, params?: unknown[]) => (await t.query<T>(sql, params)).rows)),
  };
}

/** One per process, however many bundles ask for it. */
const shared = globalThis as unknown as { accountDb?: Promise<Db> };
export function db(): Promise<Db> {
  shared.accountDb ??= (embedded() ? inProcess() : postgres()).catch((e) => { shared.accountDb = undefined; throw e; });
  return shared.accountDb;
}

const done = new Set<string>();
let lookedAt = 0;
/** Is it there, with the tables this needs? Deploying before migrating must not break anything. */
export async function ready(needs: Needs = "0001_accounts"): Promise<boolean> {
  if (done.has(needs)) return true;
  if (!hasDatabase() || Date.now() - lookedAt < 15_000) return false;
  try {
    for (const m of await (await db()).query<{ name: string }>("select name from migration")) done.add(m.name);
  } catch (e) {
    console.error("account: database not ready", (e as { code?: string }).code ?? "");
  }
  lookedAt = Date.now();
  return done.has(needs);
}
