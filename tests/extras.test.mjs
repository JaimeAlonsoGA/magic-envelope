// The envelope's extras: stamp and postmark, lining, zip, ribbon, confetti, and the scratch-off of earlier letters. Same handlers as the app.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const store = await import("../src/lib/store.server.ts");
const { Card } = await import("../src/lib/model.ts");
const { countPictures } = await import("../src/lib/pictures.ts");
const { closing } = await import("../src/lib/closure/look.ts");
const { cardStyle } = await import("../src/lib/envelope.ts");
const { fromPreset } = await import("../src/lib/presets.ts");
const { OCCASION } = await import("../src/lib/occasions.ts");
const { envelopeOf } = await import("../src/lib/envelope.ts");
const mcp = await import("../src/app/api/mcp/route.ts");

let n = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.9.${++n >> 8}.${n & 255}`, "content-type": "application/json", ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const text = (t) => ({ id: "t1", type: "text", text: t });
const create = async (body) => (await letters.POST(req("POST", body))).json();
const base = { v: 1, lang: "es", kind: "birthday", style: "parchment", seal: "", blocks: [text("hola")] };

test("every idea is part of a letter, and only what makes sense is kept", () => {
  const ok = (more) => Card.safeParse({ ...base, ...more }).success;
  assert.ok(ok({ closure: { type: "zip" } }));
  assert.ok(ok({ closure: { type: "zip", metal: "brass", color: "#123456", charm: { type: "text", text: "AJ" } } }));
  assert.ok(ok({ closure: { type: "ribbon", cloth: "velvet", color: "#8c1527", text: "Nos casamos" } }));
  assert.ok(ok({ lining: { pattern: "marble" } }));
  assert.ok(ok({ lining: { image: "/api/file/a.png" } }));
  assert.ok(ok({ confetti: true }) && ok({ confetti: "art" }));
  assert.ok(ok({ scratch: {} }) && ok({ scratch: { under: "date" } }) && ok({ scratch: { under: { image: "/api/file/a.png" }, color: "#d8a23a" } }));
  assert.ok(!ok({ lining: { pattern: "tartan" } }));
  assert.ok(!ok({ lining: { pattern: "marble", image: "/api/file/a.png" } }), "one or the other");
  assert.ok(!ok({ closure: { type: "ribbon", cloth: "silk" } }));
  assert.ok(!ok({ confetti: "lots" }));
  assert.ok(!ok({ closure: { type: "ribbon", text: "x".repeat(41) } }), "a ribbon carries a few words");
});

test("each occasion starts with its own: a ribbon, a zip, confetti, a lining; no scratch-off any more", () => {
  const made = (kind) => fromPreset(kind, OCCASION[kind].styles[0], "es");
  assert.equal(made("wedding").closure.type, "ribbon");
  assert.equal(made("christmas").closure.type, "ribbon");
  assert.equal(made("savethedate").closure.type, "zip");
  assert.equal(made("birthday").confetti, true);
  assert.ok(made("wedding").lining);
  assert.ok(!made("event").lining, "a ticket for an event goes plain inside");
  assert.equal(made("genderreveal").scratch, undefined, "the scratch-off is no longer offered");
  assert.equal(made("letter").confetti, undefined);
  for (const kind of ["wedding", "birthday", "letter"]) {
    const stamp = made(kind).envelope.blocks["front-tr"];
    assert.equal(stamp.type, "stamp");
    assert.equal(stamp.art, true, `${kind}: a stamp drawn for it`);
    assert.equal(stamp.keep, false, `${kind}: not on the open letter unless asked`);
  }
  assert.equal(made("wedding").envelope.blocks["front-tr"].postmark, false, "no postmark where it isn't mail");
  assert.deepEqual(made("letter").envelope.blocks["front-tr"].postmark, {}, "a letter in the post is postmarked");
});

test("a letter from before has none of them, and closes as it did", () => {
  const old = Card.parse({ ...base, seal: "icon:cake" });
  for (const k of ["lining", "confetti", "scratch"]) assert.equal(old[k], undefined);
  assert.deepEqual(closing(old, cardStyle(old)).type, "sticker");
  const stamp = Card.parse({ ...base, envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle" } } } }).envelope.blocks["front-tr"];
  assert.equal(stamp.art, undefined, "a classic stamp stays classic");
});

test("the scratch-off takes the closure's place, and the closure comes back when it goes", () => {
  const card = Card.parse({ ...base, closure: { type: "ribbon" }, scratch: { under: "date" } });
  assert.equal(closing(card, cardStyle(card)).type, "scratch");
  const { scratch, ...without } = card;
  assert.ok(scratch);
  assert.equal(closing(without, cardStyle(without)).type, "ribbon");
});

test("the API sets them, reads them back and takes them away", async () => {
  const a = await create({ preset: "birthday", blocks: [text("x")], closure: { type: "zip", metal: "silver" }, lining: { pattern: "waves" }, confetti: "art" });
  assert.ok(a.id, JSON.stringify(a));
  const auth = { authorization: `Bearer ${a.editKey}` };
  const got = async () => (await (await letter.GET(req("GET", undefined, auth), at(a.id))).json()).card;
  assert.deepEqual((await got()).closure, { type: "zip", metal: "silver" });
  assert.deepEqual((await got()).lining, { pattern: "waves" });
  assert.equal((await got()).confetti, "art");

  const r = await letter.PATCH(req("PATCH", { lining: null, confetti: null, closure: { type: "ribbon", cloth: "twine" } }, auth), at(a.id));
  assert.equal(r.status, 200, await r.clone().text());
  const after = await got();
  assert.equal(after.lining, undefined);
  assert.equal(after.confetti, undefined);
  assert.deepEqual(after.closure, { type: "ribbon", cloth: "twine" });
});

test("the envelope's photos are pictures like any other: counted, and only from public addresses", async () => {
  const own = (i) => `/api/file/x${i}.png`;
  const card = {
    blocks: [],
    closure: { type: "zip", charm: { type: "image", src: own(1) } },
    lining: { image: own(2) },
    scratch: { under: { image: own(3) } },
    envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle", image: own(4) } } },
  };
  assert.equal(countPictures(card), 4);
  assert.equal(countPictures({ ...card, lining: { image: own(1) } }), 3, "the same picture twice is one");

  const bad = "http://127.0.0.1/a.png";
  const a = await create({
    preset: "birthday", blocks: [text("x")],
    closure: { type: "zip", charm: { type: "image", src: bad } }, lining: { image: bad },
    envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle", image: bad } } },
  });
  assert.ok(a.id, JSON.stringify(a));
  const saved = await store.loadCard(a.id);
  assert.equal(saved.closure.charm, undefined);
  assert.deepEqual(saved.lining, { pattern: "art" });
  const stamp = saved.envelope.blocks["front-tr"];
  assert.equal(stamp.image, undefined);
  assert.equal(stamp.art, true);
});

const tool = async (name, args) => {
  const r = await mcp.POST(new Request("http://localhost/api/mcp", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": `10.8.0.${++n & 255}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  }));
  const body = await r.text();
  const json = JSON.parse(body.startsWith("{") ? body : body.split("\n").find((l) => l.startsWith("data:")).slice(5));
  assert.ok(!json.error && !json.result?.isError, body);
  return JSON.parse(json.result.content[0].text);
};
const stampOf = async (id, key) => (await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${key}` }), at(id))).json()).card.envelope.blocks["front-tr"];
const DRAWING = [[[0.2, 0.3], [0.8, 0.3]], [[0.5, 0.5]]];

test("a stamp from the API has no postmark and stays off the letter, unless asked", async () => {
  const a = await create({ preset: "party", blocks: [text("x")], envelope: { blocks: { "front-tr": { type: "stamp", stamp: "rocket", art: true } } } });
  assert.ok(a.id, JSON.stringify(a));
  const s = await stampOf(a.id, a.editKey);
  assert.equal(s.postmark, false);
  assert.equal(s.keep, false);
  const blank = await create({ blocks: [text("x")] });
  const b = await stampOf(blank.id, blank.editKey);
  assert.equal(b.postmark, false, "a letter from blocks alone has a clean stamp too");
});

test("the API makes a hand-drawn stamp with its own postmark, kept on the letter", async () => {
  const stamp = { type: "stamp", stamp: "love", drawing: DRAWING, postmark: { text: "  Lisboa,   con amor  ", date: false }, keep: true };
  const a = await create({ preset: "letter", blocks: [text("x")], envelope: { blocks: { "front-tr": stamp } } });
  assert.ok(a.id, JSON.stringify(a));
  const s = await stampOf(a.id, a.editKey);
  assert.deepEqual(s.drawing, DRAWING);
  assert.deepEqual(s.postmark, { text: "Lisboa, con amor", date: false });
  assert.equal(s.keep, true);
  const env = envelopeOf(await store.loadCard(a.id)).slots["front-tr"];
  assert.deepEqual(env.face.drawing, DRAWING);
  assert.deepEqual(env.postal, { town: "Lisboa, con amor" }, "no day on it");
  assert.equal(env.keep, true);
  // too long is cut to what fits round the ring; a wrong one is refused
  const long = await create({ blocks: [text("x")], envelope: { blocks: { "front-tr": { type: "stamp", stamp: "love", postmark: { text: "x".repeat(40) } } } } });
  assert.equal((await stampOf(long.id, long.editKey)).postmark.text.length, 24);
  const bad = await letters.POST(req("POST", { blocks: [text("x")], envelope: { blocks: { "front-tr": { type: "stamp", stamp: "love", postmark: true } } } }));
  assert.equal(bad.status, 400);
});

test("MCP creates and changes a stamp's postmark and keep, like the REST API", async () => {
  const a = await tool("create_letter", { preset: "birthday", blocks: [text("x")], envelope: { blocks: { "front-tr": { type: "stamp", stamp: "cake", art: true, postmark: { text: "Sevilla" }, keep: true } } } });
  let s = await stampOf(a.id, a.editKey);
  assert.deepEqual(s.postmark, { text: "Sevilla" });
  assert.equal(s.keep, true);
  await tool("update_letter", { id: a.id, editKey: a.editKey, envelope: { blocks: { "front-tr": { type: "stamp", stamp: "cake", drawing: DRAWING, postmark: false } } } });
  s = await stampOf(a.id, a.editKey);
  assert.equal(s.postmark, false);
  assert.equal(s.keep, false, "a new stamp is off the letter unless asked");
  assert.deepEqual(s.drawing, DRAWING);
  const got = await tool("get_letter", { id: a.id, editKey: a.editKey });
  assert.deepEqual(got.card.envelope.blocks["front-tr"].drawing, DRAWING);
});

test("a stamp from before postmarks looks as it did, also after the API sends it back", async () => {
  const old = Card.parse({ ...base, envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle", art: true } } } });
  const drawn = envelopeOf(old).slots["front-tr"];
  assert.ok(drawn.postal?.day && drawn.keep, "postmarked with its day, and kept on the letter");
  const classic = envelopeOf(Card.parse({ ...base, envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle" } } } })).slots["front-tr"];
  assert.equal(classic.mark, "plain", "a classic one keeps its plain postmark");
  assert.equal(envelopeOf(Card.parse(base)).slots["front-tr"].mark, "plain", "and so does the style's own");
  const fresh = envelopeOf(Card.parse({ ...base, envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle", postmark: false, keep: false } } } })).slots["front-tr"];
  assert.equal(fresh.mark, undefined);
  assert.equal(fresh.postal, undefined);

  const { id, key } = await store.createCard(old, [], "api");
  const auth = { authorization: `Bearer ${key}` };
  const read = await (await letter.GET(req("GET", undefined, auth), at(id))).json();
  const r = await letter.PATCH(req("PATCH", { card: { ...read.card, blocks: [text("otra")] } }, auth), at(id));
  assert.equal(r.status, 200, await r.clone().text());
  const s = (await store.loadCard(id)).envelope.blocks["front-tr"];
  assert.equal(s.postmark, undefined, "still the earlier postmark");
  assert.equal(s.keep, undefined);
});

test("a letter with a scratch-off still has it; the API no longer adds one, and can take it off", async () => {
  const made = await create({ preset: "genderreveal", blocks: [text("x")], scratch: { under: "date" } });
  assert.ok(made.id, JSON.stringify(made));
  assert.equal((await store.loadCard(made.id)).scratch, undefined, "not on a new letter");

  const { id, key } = await store.createCard(Card.parse({ ...base, closure: { type: "ribbon" }, scratch: { under: "date" } }), [], "api");
  const auth = { authorization: `Bearer ${key}` };
  const read = await (await letter.GET(req("GET", undefined, auth), at(id))).json();
  assert.deepEqual(read.card.scratch, { under: "date" });
  const back = await letter.PATCH(req("PATCH", { card: { ...read.card, scratch: { under: "art" } } }, auth), at(id));
  assert.equal(back.status, 200, await back.clone().text());
  assert.deepEqual((await store.loadCard(id)).scratch, { under: "date" }, "sent back, it stays as it was");
  const off = await letter.PATCH(req("PATCH", { scratch: null }, auth), at(id));
  assert.equal(off.status, 200);
  assert.equal((await store.loadCard(id)).scratch, undefined);
});
