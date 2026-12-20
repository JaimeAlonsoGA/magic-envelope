// The store in Postgres (lib/objects.server.ts), in every `pnpm test` mode: conditional writes, races, listings by
// prefix, bytes that come back the same, and the copy of an old Vercel Blob store into it (scripts/blob-to-db.mjs).
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const here = process.cwd(), dir = mkdtempSync(join(tmpdir(), "me-"));
symlinkSync(join(here, "migrations"), join(dir, "migrations"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true, force: true }); setTimeout(() => process.exit(), 200).unref(); });
Object.assign(process.env, { DATABASE_URL: "local", STORE: "db", BLOB_READ_WRITE_TOKEN: "", BLOB_STORE_ID: "" });

const objects = await import("../src/lib/objects.server.ts");
const records = await import("../src/lib/records.server.ts");
const store = await import("../src/lib/store.server.ts");
const { db } = await import("../src/lib/account/db.server.ts");
const fakeBlob = await import("./blob.mjs");
const { copyAll } = await import("../scripts/blob-to-db.mjs");
const query = async (sql, params) => (await db()).query(sql, params);

test("it is the database", () => assert.equal(objects.storeKind(), "db"));

test("a write only goes over the version it was told, and a new one never over one that is there", async () => {
  await objects.writeObject("t/a.json", "1", { type: "application/json" });
  await assert.rejects(objects.writeObject("t/a.json", "2", { type: "application/json" }), objects.ChangedError);
  const one = await objects.readObject("t/a.json");
  await objects.writeObject("t/a.json", "2", { type: "application/json", ifMatch: one.etag });
  await assert.rejects(objects.writeObject("t/a.json", "3", { type: "application/json", ifMatch: one.etag }), objects.ChangedError);
  await assert.rejects(objects.deleteObjects("t/a.json", { ifMatch: one.etag }), objects.ChangedError);
  await objects.writeObject("t/a.json", "4", { type: "application/json", overwrite: true });
  assert.equal(Buffer.from((await objects.readObject("t/a.json")).bytes).toString(), "4");
  await objects.deleteObjects("t/a.json", { ifMatch: (await objects.readObject("t/a.json")).etag });
  assert.equal(await objects.readObject("t/a.json"), null);
});

test("many changes at once all count, and a removal waits for what it was told", async () => {
  await Promise.all(Array.from({ length: 25 }, () => records.update("t/count.json", (n) => (n ?? 0) + 1)));
  assert.equal(await records.read("t/count.json"), 25);
  assert.equal(await records.take("t/count.json", (n) => n < 10), null);
  assert.equal(await records.take("t/count.json", (n) => n === 25), 25);
  assert.equal(await records.read("t/count.json"), null);
});

test("a listing has the names under its prefix and nothing else, whatever they hold", async () => {
  for (const n of ["l/a_b/1", "l/a_b/2", "l/axb/3", "l/a%b/4", "l/a_b", "l/a_c/5"]) await objects.writeObject(n, "x", { type: "text/plain", overwrite: true });
  assert.deepEqual((await records.names("l/a_b/")).map((n) => n.name), ["l/a_b/1", "l/a_b/2"]);
  assert.deepEqual((await records.names("l/a%b/")).map((n) => n.name), ["l/a%b/4"]);
  assert.equal((await records.names("l/")).length, 6);
  assert.ok((await records.names("l/a_b/")).every((n) => Math.abs(Date.now() - n.at) < 60_000));
  await records.remove(["l/a_b/1", "l/a_b/2", "l/nothing"]);
  assert.deepEqual(await records.names("l/a_b/"), []);
});

test("a picture comes back byte for byte", async () => {
  const bytes = new Uint8Array(300_000).map((_, i) => (i * 7) % 256);
  await store.saveImage("abcdefghijkl.png", new Blob([bytes]), "image/png");
  assert.deepEqual(await store.readImage("abcdefghijkl.png"), bytes);
  assert.equal(await store.readImage("missing00000.png"), null);
  assert.equal((await query("select type from object where name = 'img/abcdefghijkl.png'"))[0].type, "image/png");
});

test("a letter, its answers and its deletion", async () => {
  const card = { lang: "es", blocks: [{ type: "text", text: "Hola" }] };
  const made = await store.createCard(card); // its shape is model.ts's business: the store is what this is about
  assert.equal(await store.exists(made.id), true);
  assert.ok(await store.saveRsvp(made.id, "guest1", "yes"));
  assert.ok(await store.saveRsvp(made.id, "guest1", "no"));
  assert.deepEqual((await store.listRsvps(made.id)).map((r) => [r.who, r.answer]), [["guest1", "no"]]);
  assert.equal(await store.deleteCard(made.id, made.key), true);
  assert.equal(await store.exists(made.id), false);
  assert.deepEqual(await store.listRsvps(made.id), []);
});

test("an old Blob store is copied in once: what is there already stays", async () => {
  const put = (n, body) => fakeBlob.put(n, body, { allowOverwrite: true });
  await put("cards/old0000001.json", JSON.stringify({ old: true }));
  await put("img/old000000001.jpg", new Uint8Array([1, 2, 3, 255]));
  await put("ratings/5~abc", "2026-12-01");
  await objects.writeObject("ratings/5~abc", "newer", { type: "text/plain" });
  assert.deepEqual(await copyAll(fakeBlob, query), { files: 3, copied: 2, there: 1 });
  assert.deepEqual(await records.read("cards/old0000001.json"), { old: true });
  assert.deepEqual(await store.readImage("old000000001.jpg"), new Uint8Array([1, 2, 3, 255]));
  assert.equal(Buffer.from((await objects.readObject("ratings/5~abc")).bytes).toString(), "newer");
  assert.deepEqual(await copyAll(fakeBlob, query), { files: 3, copied: 0, there: 3 });
});

test("a video asked for in pieces: only the piece is read, and the answer is as before", async () => {
  const file = await import("../src/app/api/file/[name]/route.ts");
  const bytes = new Uint8Array(1_000_000).map((_, i) => (i * 13) % 256);
  await store.saveImage("abcdefghijkm.mp4", bytes, "video/mp4");
  const get = (range) => file.GET(new Request("http://localhost/api/file/abcdefghijkm.mp4", { headers: range ? { range } : {} }), { params: Promise.resolve({ name: "abcdefghijkm.mp4" }) });
  const piece = async (range) => { const r = await get(range); return [r.status, r.headers.get("content-range"), new Uint8Array(await r.arrayBuffer())]; };
  assert.deepEqual(await piece("bytes=0-1"), [206, "bytes 0-1/1000000", bytes.slice(0, 2)]);
  assert.deepEqual(await piece("bytes=999990-"), [206, "bytes 999990-999999/1000000", bytes.slice(999990)]);
  assert.deepEqual(await piece("bytes=-5"), [206, "bytes 999995-999999/1000000", bytes.slice(-5)]);
  assert.deepEqual(await piece("bytes=500000-500009"), [206, "bytes 500000-500009/1000000", bytes.slice(500000, 500010)]);
  assert.deepEqual(await piece("bytes=999999-2000000"), [206, "bytes 999999-999999/1000000", bytes.slice(-1)]);
  assert.equal((await get("bytes=1000000-")).status, 416);
  assert.equal((await get("bytes=1000000-")).headers.get("content-range"), "bytes */1000000");
  const whole = await get();
  assert.equal(whole.status, 200);
  assert.deepEqual(new Uint8Array(await whole.arrayBuffer()), bytes);
  const none = await file.GET(new Request("http://localhost/api/file/nothing00000.mp4", { headers: { range: "bytes=0-1" } }), { params: Promise.resolve({ name: "nothing00000.mp4" }) });
  assert.equal(none.status, 404);
});
