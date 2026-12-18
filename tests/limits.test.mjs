// What a stranger can send: sizes, how often, addresses, and what the answers give away. Same handlers as the app.
import assert from "node:assert/strict";
import dns from "node:dns";
import { mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import { syncBuiltinESMExports } from "node:module";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const realLookup = dns.lookup, names = {};
dns.lookup = (name, options, cb) => names[name] ? process.nextTick(cb, null, names[name].map((address) => ({ address, family: net.isIP(address) }))) : realLookup(name, options, cb);
syncBuiltinESMExports();

const publish = await import("../src/app/api/publish/route.ts");
const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");
const store = await import("../src/lib/store.server.ts");
const { isPublicAddress } = await import("../src/lib/public-address.ts");
const { ingestRemoteImage } = await import("../src/lib/media.server.ts");
const { safeUrl } = await import("../src/lib/actions.ts");

let n = 0;
const req = (method, body, { ip = `10.1.${++n >> 8}.${n & 255}`, ...headers } = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": ip, "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
  body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const call = async (name, args, ip) => {
  const raw = await (await mcp.POST(req("POST", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, ip && { ip }))).text();
  const json = JSON.parse(raw.startsWith("{") ? raw : raw.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return { error: !!(json.error || json.result?.isError), text: json.result?.content?.[0]?.text ?? JSON.stringify(json.error), size: raw.length };
};
const text = (t, id = "t1") => ({ id, type: "text", text: t });
const create = async (body) => (await letters.POST(req("POST", body))).json();

test("MCP tools have the API's limits, and share the count with it", async () => {
  const small = { blocks: [text("x")] }, ip = "10.200.0.1";
  for (let i = 0; i < 30; i++) assert.equal((await letters.POST(req("POST", small, { ip }))).status, 201);
  for (let i = 0; i < 30; i++) assert.ok(!(await call("create_letter", small, ip)).error);
  const over = await call("create_letter", small, ip);
  assert.ok(over.error);
  assert.match(over.text, /Too many requests/);
  assert.equal((await letters.POST(req("POST", small, { ip }))).status, 429);
  assert.ok(!(await call("create_letter", small)).error, "another connection goes on");

  const a = await create(small), who = { id: a.id, editKey: a.editKey };
  const times = async (max, name, args, ip) => {
    for (let i = 0; i < max; i++) assert.ok(!(await call(name, args, ip)).error, `${name} ${i}`);
    assert.match((await call(name, args, ip)).text, /Too many requests/);
  };
  await times(300, "get_letter", who, "10.200.0.2");
  assert.match((await call("get_catalog", {}, "10.200.0.2")).text, /Too many requests/);
  await times(120, "update_letter", { ...who, blocks: [text("y")] }, "10.200.0.3");
  assert.match((await call("delete_letter", who, "10.200.0.3")).text, /Too many requests/);
  await times(30, "rate_app", { ...who, stars: 5 }, "10.200.0.4");
  // wrong ones count too
  for (let i = 0; i < 60; i++) assert.ok((await call("create_letter", { blocks: [0] }, "10.200.0.5")).error);
  assert.match((await call("create_letter", small, "10.200.0.5")).text, /Too many requests/);
});

test("MCP still says what a letter looks like", async () => {
  const raw = await (await mcp.POST(req("POST", { jsonrpc: "2.0", id: 1, method: "tools/list" }))).text();
  const { result } = JSON.parse(raw.startsWith("{") ? raw : raw.split("\n").find((l) => l.startsWith("data:")).slice(5));
  const schema = result.tools.find((t) => t.name === "create_letter").inputSchema;
  assert.equal(schema.type, "object");
  assert.ok(schema.properties.blocks && schema.properties.guests && schema.properties.style.enum.length > 5);
});

test("a letter of any ordinary length is saved; a huge one is refused everywhere", async () => {
  const novel = Array.from({ length: 4 }, (_, i) => text("Había una vez una fiesta. ".repeat(1900), `t${i}`)); // some 38,000 words
  const a = await create({ blocks: novel });
  assert.ok(a.id, JSON.stringify(a));
  const huge = Array.from({ length: 6 }, (_, i) => text("x".repeat(49_000), `t${i}`));
  const { card } = await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${a.editKey}` }), at(a.id))).json();
  assert.deepEqual(await (await publish.POST(req("POST", { card: { ...card, blocks: huge } }))).json(), { error: "long" });
  assert.equal((await create({ blocks: huge })).error.code, "too_long");
  assert.match((await call("create_letter", { blocks: huge })).text, /up to 250000 characters/);
  const r = await letter.PATCH(req("PATCH", { blocks: huge }, { authorization: `Bearer ${a.editKey}` }), at(a.id));
  assert.equal((await r.json()).error.code, "too_long");
});

test("however wrong the input, the answer is short", async () => {
  for (const body of ['{"blocks":[' + "0,".repeat(1_999_999) + "0]}", JSON.stringify({ blocks: Array(50).fill(0) }), JSON.stringify({ blocks: [{ type: "date", start: "x".repeat(500_000) }], envelope: { blocks: { ["k".repeat(500_000)]: 1 } } })]) {
    const res = await letters.POST(req("POST", body)), out = await res.text();
    assert.equal(res.status, 400);
    assert.ok(out.length < 25_000, `${out.length}`);
    assert.ok(JSON.parse(out).error.issues.length <= 20);
  }
  assert.equal(JSON.parse(await (await letters.POST(req("POST", { blocks: Array(50).fill(0) }))).text()).error.more, 30);
  const tool = await call("create_letter", { blocks: Array(500_000).fill(0) });
  assert.ok(tool.error && tool.size < 10_000, `${tool.size}`);
  const a = await create({ blocks: [text("x")] });
  const patch = await call("update_letter", { id: a.id, editKey: a.editKey, blocks: Array(60).fill(0) });
  assert.ok(patch.error && patch.size < 10_000, `${patch.size}`);
});

test("a style or an occasion that doesn't exist is answered with all that do", async () => {
  const { STYLE_IDS } = await import("../src/lib/styles.ts"), { KINDS } = await import("../src/lib/model.ts");
  for (const [field, all] of [["style", STYLE_IDS], ["preset", KINDS]]) {
    const wrong = { [field]: "nope", blocks: [text("x")] };
    for (const said of [(await create(wrong)).error.issues[0].message, (await call("create_letter", wrong)).text]) for (const id of all) assert.ok(said.includes(`"${id}"`), `${field} ${id}`);
  }
});

test("guests never get the contacts the host isn't using", async () => {
  const contacts = { whatsapp: "+34600000001", sms: "+34600000002", email: "unused@example.com" };
  const a = await create({ blocks: [{ type: "rsvp", channel: "whatsapp", contacts }], guests: [{ name: "Leo" }] });
  for (const g of [undefined, a.guests[0].id]) {
    const seen = JSON.stringify(await store.loadPublished(a.id, g));
    assert.ok(seen.includes("+34600000001"));
    assert.ok(!seen.includes("+34600000002") && !seen.includes("unused@example.com"));
  }
  // the host keeps them
  const own = await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${a.editKey}` }), at(a.id))).json();
  assert.deepEqual(own.card.blocks[0].contacts, contacts);
});

test("only public addresses are public", () => {
  for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "100.128.0.1", "2606:4700:4700::1111", "[2a00:1450:4003:80f::200e]"]) assert.ok(isPublicAddress(ip), ip);
  for (const ip of [
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "192.0.2.1", "198.18.0.1", "198.51.100.1", "203.0.113.5", "224.0.0.1", "255.255.255.255",
    "::1", "[::1]", "::", "::ffff:127.0.0.1", "[::ffff:7f00:1]", "::ffff:8.8.8.8", "::127.0.0.1", "64:ff9b::7f00:1", "64:ff9b:1::1", "fd00::1", "fe80::1", "fec0::1", "ff02::1", "100::1", "2001::1", "2001:db8::1", "2002:7f00:1::", "3fff::1",
    "localhost", "", "1.2.3",
  ]) assert.ok(!isPublicAddress(ip), ip);
});

test("pictures are only fetched from public addresses, whatever the address, the name or a redirect says", async () => {
  const went = [], realConnect = net.connect;
  let location = "";
  const server = http.createServer((q, r) => r.writeHead(302, { location, connection: "close" }).end()).listen(0, "127.0.0.1");
  await new Promise((ok) => server.once("listening", ok));
  // 93.184.216.34 is played by a server here; anything else that gets as far as connecting is written down
  net.connect = (o, ...rest) => {
    went.push(o.host);
    return o.host === "93.184.216.34" ? realConnect({ host: "127.0.0.1", port: server.address().port }, ...rest) : realConnect(o, ...rest);
  };
  try {
    for (const url of ["http://127.0.0.1/a.png", "http://2130706433/a.png", "http://0x7f.1/a.png", "http://[::1]/a.png", "http://[::ffff:127.0.0.1]/a.png", "http://[64:ff9b::7f00:1]/a.png", "http://169.254.169.254/latest", "http://localhost/a.png", "http://a.internal./a.png"]) {
      await assert.rejects(ingestRemoteImage(url), /blocked/, url);
      assert.deepEqual(went, [], url);
    }
    for (location of ["http://[::1]/a.png", "http://[::ffff:a9fe:a9fe]/", "http://10.0.0.1/", "//127.0.0.1/a.png"]) {
      went.length = 0;
      await assert.rejects(ingestRemoteImage("http://93.184.216.34/a.png"), /blocked/, location);
      assert.deepEqual(went, ["93.184.216.34"], location);
    }
    // a name that answers with a private address, alone or among public ones, directly or after a redirect
    for (const answer of [["127.0.0.1"], ["::1"], ["::ffff:10.0.0.1"], ["8.8.8.8", "192.168.1.1"]]) {
      names["pictures.example"] = answer;
      location = "http://pictures.example/a.png";
      for (const url of [location, "http://93.184.216.34/a.png"]) await assert.rejects(ingestRemoteImage(url), (e) => /blocked address/.test(`${e.message} ${e.cause?.message}`), `${answer} ${url}`);
    }
  } finally { net.connect = realConnect; server.close(); }
});

test("an address that looks like a path of ours but leads elsewhere is refused", () => {
  assert.equal(safeUrl("/api/file/a.png"), "/api/file/a.png");
  for (const u of ["//evil.example", "/\\evil.example", "/\t/evil.example", "/\n\\evil.example", "javascript:alert(1)"]) assert.equal(safeUrl(u), null, JSON.stringify(u));
});

test("the photo that closes an envelope is a picture like any other: counted, and only from public addresses", async () => {
  const shut = (src) => ({ closure: { type: "sticker", art: { type: "image", src }, finish: "vinyl" } });
  const own = (i) => `/api/file/own${i}.png`, blocks = Array.from({ length: 50 }, (_, i) => [own(i), own(i + 50)]).flat().map((src, i) => ({ id: `i${i}`, type: "image", src })).slice(0, 59);
  // 100 different ones fit in a gallery of pictures and boards; the closure's is one more
  const board = Array.from({ length: 41 }, (_, i) => ({ id: `b${i}`, kind: "image", value: own(i + 100) }));
  const { countPictures, tooManyPictures } = await import("../src/lib/pictures.ts");
  const full = { blocks: [...blocks, { id: "d", type: "dress", board }] };
  assert.equal(countPictures(full), 100);
  assert.equal(tooManyPictures(full), false);
  assert.equal(tooManyPictures({ ...full, ...shut(own(1)) }), false, "already in the letter");
  assert.equal(tooManyPictures({ ...full, ...shut(own(999)) }), true);

  for (const src of ["http://127.0.0.1/a.png", "http://169.254.169.254/latest", "http://[::1]/a.png", "file:///etc/passwd", "/api/filed/../x"]) {
    const a = await create({ preset: "birthday", blocks: [text("x")], ...shut(src) });
    assert.ok(a.id, JSON.stringify(a));
    const { closure } = await store.loadCard(a.id);
    assert.notEqual(closure.art?.type, "image", `${src}: closes as its occasion does`);
  }
});
