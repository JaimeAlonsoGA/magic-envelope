// Who waits for answers as messages: letters from before guests answered on the letter. Through the same
// handlers the app, the API and MCP use, with letters the code from before really stored (tests/fixtures).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const before = JSON.parse(readFileSync(new URL("./fixtures/letters-before-replies.json", import.meta.url), "utf8"));
const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir); // .data/ goes here
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const fake = process.env.FAKE_BLOB ? (await import("./blob.mjs")).blobs : null;
const publish = await import("../src/app/api/publish/route.ts");
const cardRoute = await import("../src/app/api/card/[id]/route.ts");
const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");
const store = await import("../src/lib/store.server.ts");

let n = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.2.0.${++n}`, "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const app = async (body) => (await publish.POST(req("POST", body))).json();
const api = async (body) => (await letters.POST(req("POST", body))).json();
const patch = (id, key, body) => letter.PATCH(req("PATCH", body, { authorization: `Bearer ${key}` }), at(id));
const tool = async (name, args) => {
  const raw = await (await mcp.POST(req("POST", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }))).text();
  const { result } = JSON.parse(raw.startsWith("{") ? raw : raw.split("\n").find((l) => l.startsWith("data:")).slice(5));
  assert.ok(!result.isError, result.content[0].text);
  return JSON.parse(result.content[0].text);
};
const messages = async (id, guest) => (await store.loadPublished(id, guest)).messagesHost;

function put(name) {
  const id = `old${name}001`, { key, stored } = before[name], body = JSON.stringify(stored);
  if (fake) fake.set(`cards/${id}.json`, { body: Buffer.from(body), etag: crypto.randomUUID(), at: new Date() });
  else {
    mkdirSync(join(dir, ".data/cards"), { recursive: true });
    writeFileSync(join(dir, `.data/cards/${id}.json`), body);
  }
  return { id, key, card: stored.card, guests: stored.guests };
}
const rsvp = { type: "rsvp", channel: "whatsapp", contacts: { whatsapp: "+34600000000" } };

test("letters from before answer by message, however they were made", async () => {
  for (const name of Object.keys(before)) {
    const old = put(name);
    assert.equal(await messages(old.id), true, name);
    assert.equal(await messages(old.id, old.guests[0].id), true, `${name}, personal link`);
  }
});

test("changing one from before, in any way, leaves it as it was", async () => {
  const old = put("whatsapp"), { id, key } = old;
  // what the app sends now: the same letter with its RSVP switched on
  const adopted = { ...old.card, blocks: old.card.blocks.map((b) => (b.type === "rsvp" ? { ...b, collect: true } : b)) };
  assert.equal((await app({ card: adopted, id, key, guests: [...old.guests, { id: "mar001", name: "Martina" }] })).id, id);
  assert.equal(await messages(id, "mar001"), true, "the app");
  assert.equal((await patch(id, key, { style: "parchment", blocks: [rsvp] })).status, 200);
  assert.equal(await messages(id), true, "the API");
  await tool("update_letter", { id, editKey: key, blocks: [rsvp], addGuests: [{ name: "Ana" }] });
  assert.equal(await messages(id), true, "MCP");
});

test("new letters don't, however they are made or changed", async () => {
  const { card, guests } = put("whatsapp");
  const a = await app({ card, guests }), b = await api({ blocks: [rsvp] }), c = await tool("create_letter", { blocks: [rsvp] });
  for (const id of [a.id, b.id, c.id]) assert.equal(await messages(id), false);
  await app({ card, guests, id: a.id, key: a.key });
  assert.equal((await patch(b.id, b.editKey, { blocks: [rsvp] })).status, 200);
  await tool("update_letter", { id: c.id, editKey: c.editKey, blocks: [rsvp] });
  for (const id of [a.id, b.id, c.id]) assert.equal(await messages(id), false);
});

test("one from before that was deleted and is published again is a new letter", async () => {
  const { id, key, card, guests } = put("whatsapp");
  assert.equal((await cardRoute.DELETE(req("DELETE", undefined, { "x-edit-key": key }), at(id))).status, 204);
  const again = await app({ card, guests, id, key });
  assert.notEqual(again.id, id);
  assert.equal(await messages(again.id), false);
});

test("what an account, a new edit link or taking it down change leaves the mark as it was", async () => {
  const old = put("whatsapp"), fresh = await app({ card: old.card, guests: old.guests });
  for (const [{ id, key }, expected] of [[old, true], [fresh, false]]) {
    const next = await store.renewKey(id, key);
    assert.ok(next);
    assert.equal(await messages(id), expected, "a new edit link");
    await store.blockCard(id, true);
    await store.blockCard(id, false);
    assert.equal(await messages(id), expected, "taken down and put back");
    await store.lockCard(id);
    assert.equal(await store.saveCard(id, old.card, next.key, old.guests), null);
    assert.ok(await store.saveCard(id, old.card, store.OWNER, old.guests));
    assert.equal(await messages(id), expected, "saved from its account");
  }
});
