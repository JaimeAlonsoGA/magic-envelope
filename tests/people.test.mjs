// Your people across letters (lib/people-book.ts), and guests written as plain text through the API and MCP.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const { mergeBooks, learn, search, asGuest, BookData, letterIndex, ranked } = await import("../src/lib/people-book.ts");
const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");

let n = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.7.${++n >> 8}.${n & 255}`, "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const tool = async (name, args) => {
  const raw = await (await mcp.POST(req("POST", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }))).text();
  const { result } = JSON.parse(raw.startsWith("{") ? raw : raw.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return result;
};
let ids = 0;
const id = () => `p${String(++ids).padStart(5, "0")}`;
const names = (b) => b.people.map((p) => [p.name, p.phone ?? p.email ?? ""].filter(Boolean).join(" ")).sort();

test("people from letters go on the list once, and get what was missing", () => {
  let b = { people: [], gone: {} };
  b = learn(b, [{ name: "Ana" }, { name: "Leo", phone: "+34600000001" }], id, 1);
  b = learn(b, [{ name: "ana", phone: "+34600000002" }, { name: "Leo", phone: "+34600000001" }], id, 2);
  assert.deepEqual(names(b), ["Ana +34600000002", "Leo +34600000001"]);
  // changed on a letter: the same person changes, nobody is added
  b = learn(b, [{ name: "Ana García", phone: "+34600000002" }], id, 3, { name: "Ana", phone: "+34600000002" });
  assert.deepEqual(names(b), ["Ana García +34600000002", "Leo +34600000001"]);
  assert.equal(learn(b, [{ name: "  " }], id, 4), b, "nothing to learn, nothing changes");
  assert.ok(BookData.safeParse(b).success);
});

test("two devices: the newer change wins, removed stays removed, and nobody shows twice", () => {
  const a = { people: [{ id: "aaaa1", name: "Ana", at: 1 }, { id: "leo01", name: "Leo", at: 1 }], gone: {} };
  const b = { people: [{ id: "aaaa1", name: "Ana Gil", at: 5 }, { id: "leo01", name: "Leo", at: 1 }, { id: "mar01", name: "Marta", email: "m@example.com", at: 2 }], gone: {} };
  const one = mergeBooks(a, b, 10);
  assert.deepEqual(names(one), ["Ana Gil", "Leo", "Marta m@example.com"]);
  // Leo removed on one device, then merged with a device that still had him
  const removed = { people: one.people.filter((p) => p.id !== "leo01"), gone: { leo01: 11 } };
  assert.deepEqual(names(mergeBooks(removed, b, 12)), ["Ana Gil", "Marta m@example.com"]);
  // but changed afterwards on the other one, he comes back
  assert.deepEqual(names(mergeBooks(removed, { people: [{ id: "leo01", name: "Leo", phone: "+34600000003", at: 20 }], gone: {} }, 21)), ["Ana Gil", "Leo +34600000003", "Marta m@example.com"]);
  // the same person, seeded on two devices with two ids
  const twins = mergeBooks({ people: [{ id: "x0001", name: "Eva", at: 1 }], gone: {} }, { people: [{ id: "y0001", name: "eva", phone: "+34600000004", at: 2 }], gone: {} }, 30);
  assert.deepEqual(names(twins), ["Eva +34600000004"]);
  assert.ok(twins.gone.y0001, "the other id is told to go");
});

test("search by name, any word of it, phone or email; a pick is a new guest", () => {
  const people = [{ id: "a0001", name: "Ana García", phone: "+34600000005", at: 1 }, { id: "m0001", name: "Mamá", at: 1 }, { id: "t0001", name: "Tom", email: "tom@example.com", at: 1 }];
  const q = (s) => search(people, s).map((p) => p.name);
  assert.deepEqual(q("ma"), ["Mamá"]);
  assert.deepEqual(q("gar"), ["Ana García"]);
  assert.deepEqual(q("tom@"), ["Tom"]);
  assert.deepEqual(q("0000 05"), ["Ana García"]);
  assert.deepEqual(asGuest(people[0], "g00001"), { id: "g00001", name: "Ana García", phone: "+34600000005" });
});

test("hundreds of people: who is on a letter, and who to offer first", () => {
  const people = Array.from({ length: 300 }, (_, i) => ({ id: `q${String(i).padStart(4, "0")}`, name: `Persona ${i}`, phone: `+346${String(10000000 + i).slice(0, 8)}`, at: i }));
  const has = letterIndex([{ name: "x", phone: "+34 610 000 005" }, { name: "Persona 7" }, { name: "Persona 8", email: "other@example.com" }]);
  assert.deepEqual(people.filter(has).map((p) => p.name), ["Persona 5", "Persona 7"], "same phone, or same name without a contact");
  const letters = [[{ name: "Persona 3", phone: people[3].phone }], [{ name: "Persona 3", phone: people[3].phone }, { name: "Persona 9", phone: people[9].phone }]];
  assert.deepEqual(ranked(people, letters).slice(0, 3).map((p) => p.name), ["Persona 3", "Persona 9", "Persona 299"]);
  let t = performance.now();
  const twice = learn(learn({ people: [], gone: {} }, people, id, 1), people, id, 2);
  assert.equal(twice.people.length, 300, "the same file twice adds nobody");
  assert.ok(performance.now() - t < 1000, "quick");
});

const body = { lang: "es", preset: "birthday" };

test("the API takes guests as plain text, the way people write them", async () => {
  const r = await letters.POST(req("POST", { ...body, guests: ["Lucía, lucia@example.com", { name: "Tom" }, "Ana\nLuis, +34 600 000 000\n- Marta"] }));
  assert.equal(r.status, 201, await r.clone().text());
  const made = await r.json();
  assert.deepEqual(made.guests.map((g) => g.name), ["Lucía", "Tom", "Ana", "Luis", "Marta"]);
  assert.ok(!JSON.stringify(made).includes("lucia@example.com"), "contacts never reach the server");
  const auth = { authorization: `Bearer ${made.editKey}` };
  const p = await (await letter.PATCH(req("PATCH", { addGuests: ["Eva, eva@example.com"] }, auth), at(made.id))).json();
  assert.deepEqual(p.guests.map((g) => g.name), ["Lucía", "Tom", "Ana", "Luis", "Marta", "Eva"]);
  assert.equal(p.guests[0].id, made.guests[0].id, "links stay");
  const bad = await letters.POST(req("POST", { ...body, guests: ["ana@example.com"] }));
  assert.equal(bad.status, 400);
  assert.match(await bad.text(), /No guest name/);
});

test("MCP takes them too, and the schema says so", async () => {
  const r = await tool("create_letter", { ...body, guests: ["Lucía, +34 600 000 001", "Tom"] });
  assert.ok(!r.isError, r.content[0].text);
  const made = JSON.parse(r.content[0].text);
  assert.deepEqual(made.guests.map((g) => g.name), ["Lucía", "Tom"]);
  const u = await tool("update_letter", { id: made.id, editKey: made.editKey, guests: ["Lucía", "Hugo, hugo@example.com"] });
  assert.ok(!u.isError, u.content[0].text);
  const after = JSON.parse(u.content[0].text);
  assert.deepEqual(after.guests.map((g) => g.name), ["Lucía", "Hugo"]);
  assert.equal(after.guests[0].id, made.guests[0].id);
  const { schemas } = await import("../src/lib/api.server.ts");
  assert.match(JSON.stringify(schemas().letterInput.properties.guests), /plain text/);
});
