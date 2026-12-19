import { createRequire } from "node:module";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type { Draft } from "../src/lib/model";
import { expect, party, test } from "./helpers";

/** What takes days, or exact timing: the session's own rules, and how two versions of a letter are put together. */
test.beforeEach(({}, info) => test.skip(info.project.name !== "1280", "doesn't depend on the width"));
test.describe.configure({ mode: "serial" });

// here, this is the server: one browser at a time, whose cookies are `jar`
const require = createRequire(__filename);
const stub = (name: string, exports: object) => { const at = require.resolve(name); require.cache[at] = { id: at, filename: at, loaded: true, exports } as never; };
let jar = new Map<string, string>();
stub("server-only", {});
stub("next/headers", { cookies: async () => ({ get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n) } : undefined), set: (n: string, v: string, o: { maxAge: number }) => { if (o.maxAge > 0) jar.set(n, v); else jar.delete(n); } }) });
const env = { DATABASE_URL: "local", EMAIL_OUTBOX: "on", RESEND_API_KEY: "", VERCEL: "" }, before = { ...process.env };
const session = require("../src/lib/account/session.server") as typeof import("../src/lib/account/session.server");
const { merge, baseOf } = require("../src/lib/account/merge") as typeof import("../src/lib/account/merge");
const { seal, unseal } = require("../src/lib/account/crypto.server") as typeof import("../src/lib/account/crypto.server");
const { migrate } = require("../migrations/apply.mjs") as typeof import("../migrations/apply.mjs");

let pg: PGlite;
test.beforeAll(async () => {
  Object.assign(process.env, env);
  pg = await PGlite.create();
  const exec = async (sql: string) => ((await pg.exec(sql)).at(-1) ?? { rows: [] }) as { rows: Record<string, unknown>[] };
  expect(await migrate(exec, path.join(process.cwd(), "migrations"))).toEqual(["0001_accounts", "0002_google"]);
  expect(await migrate(exec, path.join(process.cwd(), "migrations")), "running it again does nothing").toEqual([]);
  const query = async (sql: string, params?: unknown[]) => (await pg.query(sql, params)).rows;
  (globalThis as unknown as { accountDb: unknown }).accountDb = Promise.resolve({ query, tx: (work: (q: typeof query) => unknown) => pg.transaction((t) => work(async (sql, params) => (await t.query(sql, params)).rows) as never) });
});
test.afterAll(async () => { for (const k of Object.keys(env)) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; await pg.close(); });
const later = (what: string) => pg.exec(`update session set rotated_at = rotated_at - interval '${what}', next_at = next_at - interval '${what}', seen_at = seen_at - interval '${what}', proved_at = proved_at - interval '${what}', created_at = created_at - interval '${what}'`);
async function signIn(who: string) { jar = new Map(); const id = (await session.createAccount(who))!; await session.openSession(id); return { id, cookie: jar.get("me-session")! }; }

test("a session gets a new cookie every day, and a copy of the old one ends it for both", async () => {
  const { id, cookie } = await signIn("a@example.com");
  expect(await session.readSession()).toMatchObject({ account: id, email: "a@example.com", proved: true, old: false });
  expect((await pg.query<{ hash: string }>("select hash from session")).rows[0].hash).not.toBe(cookie);
  await later("25 hours");
  const s = (await session.readSession())!;
  expect(s).toMatchObject({ old: true, proved: false });
  await session.rotate(s);
  const next = jar.get("me-session")!;
  expect(next).not.toBe(cookie);
  // the answer with the new one got lost: the old one still works
  jar.set("me-session", cookie);
  expect(await session.readSession()).not.toBeNull();
  // the browser shows it has the new one; requests that were already on their way are fine
  jar.set("me-session", next);
  expect(await session.readSession()).toMatchObject({ old: false });
  jar.set("me-session", cookie);
  expect(await session.readSession()).not.toBeNull();
  // later, only somebody with a copy would bring the old one
  await later("2 minutes");
  jar.set("me-session", cookie);
  expect(await session.readSession()).toBeNull();
  jar.set("me-session", next);
  expect(await session.readSession()).toBeNull();
});

test("a session ends by itself, with the account, and everywhere at once", async () => {
  const a = await signIn("b@example.com");
  await later("91 days");
  expect(await session.readSession()).toBeNull();
  jar = new Map(); await session.openSession(a.id);
  const first = jar.get("me-session")!;
  jar = new Map(); await session.openSession(a.id);
  await session.closeSession(await session.readSession(), true);
  expect([...jar.keys()], "only that this address got in from here").toEqual(["me-known"]);
  expect(await session.knows("b@example.com")).toBe(true);
  expect(await session.knows("a@example.com")).toBe(false);
  jar.set("me-session", first);
  expect(await session.readSession()).toBeNull();
  jar = new Map(); await session.openSession(a.id);
  await pg.query("update account set deleting_at = now() where id = $1", [a.id]);
  expect(await session.readSession()).toBeNull();
  for (const bad of ["", "x", "x".repeat(43), "../../x"]) { jar.set("me-session", bad); expect(await session.readSession()).toBeNull(); }
});

test("one mailbox, one account, however it's written; confirming an address is worth half an hour", async () => {
  expect(await session.createAccount("v.era+party@gmail.com")).not.toBeNull();
  expect(await session.createAccount("vera@gmail.com")).toBeNull();
  expect(await session.createAccount("v.era@example.com")).not.toBeNull();
  expect(await session.createAccount("vera@example.com"), "elsewhere a dot may be another person").not.toBeNull();
  jar = new Map();
  await session.noteConfirmed("x@example.com");
  expect(await session.justConfirmed("x@example.com")).toBe(true);
  expect(await session.justConfirmed("y@example.com")).toBe(false);
  const real = Date.now;
  Date.now = () => real() + 31 * 60_000;
  try { expect(await session.justConfirmed("x@example.com")).toBe(false); } finally { Date.now = real; }
  jar.set("me-mail", jar.get("me-mail")!.replace(/^\d{13}/, String(real() + 9e9)));
  expect(await session.justConfirmed("x@example.com"), "a longer date isn't signed").toBe(false);
});

test("what is encrypted opens only in its own place", () => {
  const s = seal("leo@example.com", "account1/letter1");
  expect(s).not.toContain("leo");
  expect(unseal(s, "account1/letter1")).toBe("leo@example.com");
  expect(() => unseal(s, "account2/letter1")).toThrow();
  expect(() => unseal(`${s.slice(0, -4)}AAAA`, "account1/letter1")).toThrow();
});

type Content = Parameters<typeof merge>[1];
const text = (t: string) => party({ heading: { text: t } }) as unknown as Draft["card"];
const letter = (t: string, names: [string, string][] = [], more: Partial<Content> = {}): Content => ({ card: text(t), updatedAt: 1, guests: names.map(([id, name]) => ({ id, name })), ...more });
const names = (c: Content) => c.guests!.map((g) => g.name).sort();

test("merging: what only one changed is taken; both changed the words: both stay", () => {
  const was = letter("A", [["g001", "Leo"], ["g002", "Ana"]]), base = baseOf(was);
  expect(merge(base, letter("B", [["g001", "Leo"], ["g002", "Ana"]]), was).letter.card).toEqual(text("B"));
  expect(merge(base, was, letter("B")).letter.card).toEqual(text("B"));
  const both = merge(base, letter("B"), letter("C"));
  expect(both.letter.card).toEqual(text("C"));
  expect(both.copy).toEqual({ link: false });
  expect(merge(base, letter("B"), letter("B")).copy).toBeUndefined();
  // words here, guests there
  const m = merge(base, { ...was, card: text("B") }, letter("A", [["g001", "Leo"], ["g002", "Ana"], ["g003", "Hugo"]]));
  expect(m.copy).toBeUndefined();
  expect(m.letter.card).toEqual(text("B"));
  expect(names(m.letter)).toEqual(["Ana", "Hugo", "Leo"]);
});

test("merging guests: added, removed and changed on both sides; nobody is lost", () => {
  const was = letter("A", [["g001", "Leo"], ["g002", "Ana"]]), base = baseOf(was);
  expect(names(merge(base, letter("A", [["g001", "Leo"]]), was).letter), "removed here").toEqual(["Leo"]);
  expect(names(merge(base, letter("A", [["g001", "Leo"]]), letter("A", [["g001", "Leo"], ["g002", "Ana María"]])).letter), "removed here, changed there").toEqual(["Ana María", "Leo"]);
  expect(names(merge(base, letter("A", [["g001", "Leo"], ["g002", "Anita"]]), letter("A", [["g001", "Leo"], ["g002", "Ana María"]])).letter), "renamed on both").toEqual(["Ana María", "Anita", "Leo"]);
  const contact = merge(base, { ...was, guests: [{ id: "g001", name: "Leo", phone: "+34600" }, was.guests![1]] }, { ...was, guests: [{ id: "g001", name: "Leo", email: "leo@example.com" }, was.guests![1]] });
  expect(contact.letter.guests![0]).toEqual({ id: "g001", name: "Leo", phone: "+34600", email: "leo@example.com" });
  // who was written to is never forgotten, or they'd be written to twice
  expect(merge(base, { ...was, sent: { g001: 5 } }, { ...was, sent: { g002: 7 } }).letter.sent).toEqual({ g001: 5, g002: 7 });
  // each device made its own link: both letters stay
  expect(merge(base, { ...was, publishedId: "aaaaaa" }, { ...was, publishedId: "bbbbbb" })).toMatchObject({ letter: { publishedId: "bbbbbb" }, copy: { link: true } });
});
