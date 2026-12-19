// Brings the accounts' database up to date: node --env-file=.env.production.local scripts/migrate.mjs
// Run it before deploying a version that adds a file to migrations/. Running it again does nothing.
import pg from "pg";
import { fileURLToPath } from "node:url";
import { migrate } from "../migrations/apply.mjs";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url || url === "local") { console.error("Set DATABASE_URL (or DATABASE_URL_UNPOOLED) to the Postgres database."); process.exit(1); }
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("select pg_advisory_lock(727001)"); // two people at once
  const last = (r) => (Array.isArray(r) ? r.at(-1) : r);
  const ran = await migrate(async (sql) => last(await client.query(sql)), fileURLToPath(new URL("../migrations", import.meta.url)));
  console.log(ran.length ? `Done: ${ran.join(", ")}` : "Nothing to do.");
} finally {
  await client.end();
}
