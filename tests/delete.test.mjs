// Deleting letters: the id stays closed, and pictures other letters use stay. Through the same handlers the
// app, the API and MCP use. `pnpm test` runs it on both stores: .data/ and an in-memory Vercel Blob.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir); // .data/ goes here
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const fake = process.env.FAKE_BLOB ? (await import("./blob.mjs")).blobs : null;
const publish = await import("../src/app/api/publish/route.ts");
const cardRoute = await import("../src/app/api/card/[id]/route.ts");
const upload = await import("../src/app/api/upload/route.ts");
const file = await import("../src/app/api/file/[name]/route.ts");
const rsvp = await import("../src/app/api/rsvp/route.ts");
const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");
const store = await import("../src/lib/store.server.ts");

/* what is stored, behind everyone's back: letters and pictures from before this fix */
const raw = {
  write(name, body) {
    if (fake) return void fake.set(name, { body: Buffer.from(body), etag: crypto.randomUUID(), at: new Date() });
    mkdirSync(dirname(join(dir, ".data", name)), { recursive: true });
    writeFileSync(join(dir, ".data", name), body);
  },
  read(name) {
    if (fake) return fake.has(name) ? Buffer.from(fake.get(name).body).toString() : null;
    try { return readFileSync(join(dir, ".data", name), "utf8"); } catch { return null; }
  },
  names(prefix) {
    if (fake) return [...fake.keys()].filter((k) => k.startsWith(prefix));
    try { return readdirSync(join(dir, ".data", prefix)); } catch { return []; }
  },
  forget(name) { if (fake) fake.delete(name); else rmSync(join(dir, ".data", name), { force: true }); },
};

const count = (prefix) => raw.names(prefix).length;

let ip = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.0.${++ip >> 8}.${ip & 255}`, ...(body instanceof FormData ? {} : { "content-type": "application/json" }), ...headers },
  body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

const picture = async () => {
  const form = new FormData();
  form.set("file", new Blob([PNG], { type: "image/png" }), "a.png");
  return (await (await upload.POST(req("POST", form))).json()).src;
};
const there = async (src) => (await file.GET(req("GET"), { params: Promise.resolve({ name: src.split("/").pop() }) })).status === 200;
const text = (t) => ({ id: "t1", type: "text", text: t });
const image = (src, id = "i1") => ({ id, type: "image", src });
// what the app sends is a whole card: take one the API built
const base = (await (await letters.POST(req("POST", { style: "parchment", blocks: [text("x")] }))).json());
assert.ok(base.id, JSON.stringify(base));
const whole = (await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${base.editKey}` }), at(base.id))).json()).card;
const card = (t, ...srcs) => ({ ...whole, blocks: [text(t), ...srcs.map((s, i) => image(s, `i${i}`))] });

const SAME = { "x-browser": "the-same-browser-0001" };
const pub = async (c, id, key, guests = []) => (await publish.POST(req("POST", { card: c, id, key, guests }, SAME))).json();
const remove = (id, key, keep) => cardRoute.DELETE(req("DELETE", keep && { keep }, { "x-edit-key": key, ...SAME }), at(id));
const open = async (id) => (await store.loadCard(id))?.blocks[0].text ?? null;
const tool = async (name, args) => {
  const r = await mcp.POST(new Request("http://localhost/api/mcp", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": `10.9.0.${++ip}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  }));
  const body = await r.text();
  const json = JSON.parse(body.startsWith("{") ? body : body.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return { error: !!(json.error || json.result?.isError), text: json.result?.content?.[0]?.text ?? JSON.stringify(json.error) };
};

test("the photo that closes an envelope is the letter's: it stays while a letter uses it, and goes with the last", async () => {
  const src = await picture(), shut = (src) => ({ ...card("x"), closure: { type: "sticker", art: { type: "image", src }, finish: "vinyl" } });
  const a = await pub(shut(src)), b = await pub(shut(src));
  assert.equal((await remove(a.id, a.key)).status, 204);
  assert.equal(await there(src), true);
  assert.equal((await remove(b.id, b.key)).status, 204);
  assert.equal(await there(src), false);
});

test("publishing to a deleted letter's id, with any key, gives a new letter and leaves the id closed", async () => {
  const a = await pub(card("real"));
  assert.equal((await remove(a.id, a.key)).status, 204);
  for (const key of ["x".repeat(32), a.key]) {
    const b = await pub(card("again"), a.id, key);
    assert.notEqual(b.id, a.id);
    assert.notEqual(b.key, key);
    assert.equal(await open(b.id), "again");
    assert.equal(await open(a.id), null);
  }
});

test("an id that never existed, or was deleted before this fix, is never created by a save", async () => {
  const b = await pub(card("mine"), "chosenByMe", "k".repeat(32));
  assert.notEqual(b.id, "chosenByMe");
  assert.equal(await open("chosenByMe"), null);
});

test("a published letter keeps its link when saved again, and someone else's key doesn't change it", async () => {
  const a = await pub(card("one"));
  assert.deepEqual((({ id, key }) => ({ id, key }))(await pub(card("two"), a.id, a.key)), { id: a.id, key: a.key });
  assert.equal(await open(a.id), "two");
  assert.notEqual((await pub(card("three"), a.id, "z".repeat(32))).id, a.id);
  assert.equal(await open(a.id), "two");
});

test("API and MCP: nothing brings a deleted letter back", async () => {
  const a = await (await letters.POST(req("POST", { style: "parchment", blocks: [text("api")] }))).json();
  const auth = { authorization: `Bearer ${a.editKey}` };
  assert.equal((await letter.PATCH(req("PATCH", { blocks: [text("api 2")] }, auth), at(a.id))).status, 200);
  assert.equal(await open(a.id), "api 2");
  assert.equal((await letter.DELETE(req("DELETE", undefined, auth), at(a.id))).status, 204);
  assert.equal((await letter.PATCH(req("PATCH", { blocks: [text("back")] }, auth), at(a.id))).status, 403);
  assert.ok((await tool("update_letter", { id: a.id, editKey: a.editKey, blocks: [text("back")] })).error);
  assert.equal(await open(a.id), null);

  const b = await pub(card("for mcp"));
  const changed = await tool("update_letter", { id: b.id, editKey: b.key, blocks: [text("by mcp")] });
  assert.ok(!changed.error, changed.text);
  assert.equal(await open(b.id), "by mcp");
  const gone = await tool("delete_letter", { id: b.id, editKey: b.key });
  assert.ok(!gone.error, gone.text);
  assert.equal(await open(b.id), null);
  assert.ok((await tool("update_letter", { id: b.id, editKey: b.key, blocks: [text("back")] })).error);
  assert.equal(await open(b.id), null);
});

test("a picture goes with the last letter that uses it", async () => {
  const src = await picture();
  const a = await pub(card("a", src)), b = await pub(card("b", `https://magic-envelope.com${src}`)), c = await pub(card("c", src));
  await remove(a.id, a.key);
  assert.ok(await there(src));
  await letter.DELETE(req("DELETE", undefined, { authorization: `Bearer ${b.key}` }), at(b.id));
  assert.ok(await there(src));
  await tool("delete_letter", { id: c.id, editKey: c.key });
  assert.ok(!(await there(src)));
  assert.equal(raw.read(`pics/${src.split("/").pop()}.json`), null);
});

test("a stranger's letter that names my picture can't remove it", async () => {
  const src = await picture();
  const mine = await pub(card("mine", src));
  const theirs = await pub(card("theirs", src));
  await remove(theirs.id, theirs.key);
  assert.ok(await there(src));
  await pub(card("mine, edited", src), mine.id, mine.key);
  await remove(mine.id, mine.key);
  assert.ok(!(await there(src)));
});

test("a picture an earlier version of the letter showed goes too, unless another letter uses it", async () => {
  const [old, shared, now] = [await picture(), await picture(), await picture()];
  const a = await pub(card("a", old, shared)), b = await pub(card("b", shared));
  await pub(card("a", now), a.id, a.key);
  assert.ok(await there(shared));
  await remove(a.id, a.key);
  assert.deepEqual([await there(old), await there(now), await there(shared)], [false, false, true]);
  await remove(b.id, b.key);
  assert.ok(!(await there(shared)));
});

test("a duplicate that isn't published yet keeps its pictures", async () => {
  const src = await picture();
  const a = await pub(card("a", src));
  await remove(a.id, a.key, [src.split("/").pop()]);
  assert.ok(await there(src));
  const b = await pub(card("copy", src));
  await remove(b.id, b.key);
  assert.ok(!(await there(src)), "published now: it goes with it");
});

test("pictures from before this fix stay until it is known who uses them", async () => {
  const [both, only, gone] = await Promise.all([picture(), picture(), picture()]);
  const all = { both, only, gone };
  for (const s of Object.values(all)) raw.forget(`pics/${s.split("/").pop()}.json`);
  const old = (id, c) => raw.write(`cards/${id}.json`, JSON.stringify({ card: c, guests: [], key: store.hashKey("o".repeat(32)), createdAt: 1, updatedAt: 1 }));
  old("oldLetter1", card("1", both, gone));
  old("oldLetter2", card("2", both));
  old("oldLetter3", card("3", only));
  assert.equal((await remove("oldLetter1", "o".repeat(32))).status, 204);
  assert.deepEqual([await there(both), await there(gone)], [true, true]);

  const did = await store.settlePictures();
  assert.ok(did.removed >= 1);
  assert.deepEqual([await there(both), await there(only), await there(gone)], [true, true, false]);
  await remove("oldLetter2", "o".repeat(32));
  await remove("oldLetter3", "o".repeat(32));
  assert.deepEqual([await there(both), await there(only)], [false, false]);
});

test("only pictures a letter shows are written down; an address in a text or a link is just text", async () => {
  const src = await picture();
  const a = await pub(card("a", src));
  const many = Array.from({ length: 2000 }, (_, i) => `/api/file/zz${i}.png`).join(" ");
  const before = count("pics/");
  const b = await pub({ ...card("b"), blocks: [text(`${src} ${many}`), { id: "l", type: "link", label: src, href: `https://magic-envelope.com${src}` }, { id: "q", type: "qr", data: src }] });
  assert.ok(b.id);
  assert.equal(count("pics/"), before);
  // writing down someone's address gives no hold on their picture
  await pub(card("b", await picture()), b.id, b.key);
  await remove(b.id, b.key);
  assert.ok(await there(src));
  await remove(a.id, a.key);
  assert.ok(!(await there(src)));
});

test("a picture counts in every place that can show one, and its letter keeps it", async () => {
  const [board, envelope] = [await picture(), await picture()];
  const c = { ...card("a"), blocks: [text("a"), { id: "d", type: "dress", text: "", board: [{ kind: "image", value: ` https://magic-envelope.com${board}?x=1` }] }], envelope: { blocks: { "front-tl": image(envelope, "e") } } };
  const a = await pub(c), b = await pub(card("b", board, envelope));
  await remove(b.id, b.key);
  assert.deepEqual([await there(board), await there(envelope)], [true, true]);
  await remove(a.id, a.key);
  assert.deepEqual([await there(board), await there(envelope)], [false, false]);
});

const boards = (n, from = 0) => Array.from({ length: Math.ceil(n / 12) }, (_, b) => ({
  id: `b${b}`, type: "dress", text: "", board: Array.from({ length: Math.min(12, n - b * 12) }, (_, i) => ({ kind: "image", value: `/api/file/p${from + b * 12 + i}.png` })),
}));

test("more than 100 different pictures are refused everywhere, before anything is written", async () => {
  const fits = { ...whole, blocks: [...boards(100), ...boards(100).map((b) => ({ ...b, id: `again-${b.id}` }))] }; // the same ones twice
  const ok = await pub(fits);
  assert.ok(ok.id);
  const before = [count("pics/"), count("cards/")];
  const over = { ...whole, blocks: boards(101, 1000) };
  for (const body of [{ card: over }, { card: over, id: ok.id, key: ok.key }]) {
    const r = await publish.POST(req("POST", body));
    assert.deepEqual([r.status, (await r.json()).error], [400, "pictures"]);
  }
  const auth = { authorization: `Bearer ${ok.key}` };
  for (const r of [await letters.POST(req("POST", { blocks: over.blocks })), await letter.PATCH(req("PATCH", { blocks: over.blocks }, auth), at(ok.id))]) {
    const { error } = await r.json();
    assert.deepEqual([r.status, error.code], [400, "too_many_pictures"]);
    assert.match(error.message, /up to 100 .* has 101/);
  }
  for (const r of [await tool("create_letter", { blocks: over.blocks }), await tool("update_letter", { id: ok.id, editKey: ok.key, blocks: over.blocks })]) {
    assert.ok(r.error);
    assert.match(r.text, /up to 100 .* has 101/);
  }
  assert.deepEqual([count("pics/"), count("cards/")], before);
  // remote ones are counted before any is fetched
  const remote = boards(101).map((b) => ({ ...b, board: b.board.map((i) => ({ ...i, value: i.value.replace("/api/file/", "https://pictures.example/") })) }));
  assert.equal((await publish.POST(req("POST", { card: { ...whole, blocks: remote } }))).status, 400);
});

test("a letter stored with more than 100 pictures opens, can be edited down, and is deleted", async () => {
  const put = (id) => raw.write(`cards/${id}.json`, JSON.stringify({ card: { ...whole, blocks: boards(150) }, guests: [], key: store.hashKey("m".repeat(32)), createdAt: 1, updatedAt: 1 }));
  const key = "m".repeat(32), save = (id, blocks) => publish.POST(req("POST", { card: { ...whole, blocks }, id, key }));
  put("manyPics01");
  assert.ok(await store.loadCard("manyPics01"));
  assert.equal((await save("manyPics01", boards(151))).status, 400);
  assert.equal((await save("manyPics01", [text("only the words"), ...boards(150)])).status, 200);
  assert.equal((await save("manyPics01", boards(120))).status, 200);
  assert.equal((await save("manyPics01", boards(130))).status, 400);
  assert.equal((await letter.PATCH(req("PATCH", { blocks: boards(90) }, { authorization: `Bearer ${key}` }), at("manyPics01"))).status, 200);
  assert.equal((await remove("manyPics01", key)).status, 204);
  assert.equal(await store.loadCard("manyPics01"), null);
  put("manyPics02");
  assert.equal((await remove("manyPics02", key)).status, 204);
});

test("deleting wins over saves that were under way", async () => {
  for (let i = 0; i < 25; i++) {
    const src = await picture();
    const a = await pub(card("a", src));
    const saves = Array.from({ length: 4 }, (_, n) => pub(card(`s${n}`, src), a.id, a.key));
    const patch = letter.PATCH(req("PATCH", { blocks: [text("patched")] }, { authorization: `Bearer ${a.key}` }), at(a.id));
    const [del] = await Promise.all([remove(a.id, a.key), ...saves, patch]);
    assert.equal(del.status, 204);
    assert.equal(await open(a.id), null);
  }
});

test("changes made at the same time are all kept", async () => {
  const a = await pub(card("a"));
  const done = await Promise.all(Array.from({ length: 6 }, (_, n) =>
    letter.PATCH(req("PATCH", { addGuests: [{ name: `Guest ${n}` }] }, { authorization: `Bearer ${a.key}` }), at(a.id))));
  const ok = done.filter((r) => r.status === 200).length;
  assert.equal(ok, 6);
  assert.equal((await store.loadGuests(a.id)).length, 6);
});

test("deleting a letter while another takes up its picture never leaves that one without it", async () => {
  for (let i = 0; i < 25; i++) {
    const src = await picture();
    const a = await pub(card("a", src)), b = await pub(card("b"));
    const [, saved] = await Promise.all([remove(a.id, a.key), store.saveCard(b.id, card("b", src), b.key)]);
    assert.ok(saved);
    // only if it was still there when b was saved can it be expected now
    const rec = JSON.parse(raw.read(`pics/${src.split("/").pop()}.json`));
    if (!rec.partial) assert.ok(await there(src));
  }
});

test("an answer that arrives while the letter is deleted is not left behind", async () => {
  for (let i = 0; i < 15; i++) {
    const a = await pub(card("a"));
    await Promise.all([remove(a.id, a.key), rsvp.POST(req("POST", { id: a.id, answer: "yes" })), rsvp.POST(req("POST", { id: a.id, answer: "no" }))]);
    assert.equal((await store.listRsvps(a.id)).length, 0);
  }
});
