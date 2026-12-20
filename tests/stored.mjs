// The store in Postgres (STORE=db, `pnpm test:db`): what tests look at where it is kept, as they do in .data/ or the
// in-memory Vercel Blob. Import it after DATABASE_URL is set.
export const inDb = process.env.STORE === "db" && !!process.env.DATABASE_URL;
const query = async (sql, params) => (await (await import("../src/lib/account/db.server.ts")).db()).query(sql, params);

/** The files under `prefix`, as text. */
export const dbFiles = async (prefix) =>
  (await query("select name, body from object where left(name, length($1)) = $1 order by name", [prefix])).map((r) => ({ name: r.name, text: Buffer.from(r.body).toString() }));

/** Every write and removal under `prefix` fails while it is on, as the fake Blob's `broken` does. */
export async function dbDown(prefix) {
  await query(`create or replace function object_down() returns trigger language plpgsql as $$
    begin
      if left(coalesce(new.name, old.name), length(tg_argv[0])) = tg_argv[0] then raise exception 'store down'; end if;
      return coalesce(new, old);
    end $$`);
  await query("drop trigger if exists object_down on object");
  if (prefix) await query(`create trigger object_down before insert or update or delete on object for each row execute function object_down('${prefix.replace(/'/g, "")}')`);
}
