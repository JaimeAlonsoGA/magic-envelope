// The envelope's extras: stamp, lining, zip, ribbon, scratch-off and confetti. Same handlers as the app.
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

test("each occasion starts with its own: a ribbon, a zip, confetti, a lining, a scratch-off", () => {
  const made = (kind) => fromPreset(kind, OCCASION[kind].styles[0], "es");
  assert.equal(made("wedding").closure.type, "ribbon");
  assert.equal(made("christmas").closure.type, "ribbon");
  assert.equal(made("savethedate").closure.type, "zip");
  assert.equal(made("birthday").confetti, true);
  assert.ok(made("wedding").lining);
  assert.ok(!made("event").lining, "a ticket for an event goes plain inside");
  assert.ok(made("genderreveal").scratch);
  assert.equal(made("letter").confetti, undefined);
  for (const kind of ["wedding", "birthday", "letter"]) {
    const stamp = made(kind).envelope.blocks["front-tr"];
    assert.equal(stamp.type, "stamp");
    assert.equal(stamp.art, true, `${kind}: a stamp drawn for it`);
  }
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
  const a = await create({ preset: "birthday", blocks: [text("x")], closure: { type: "zip", metal: "silver" }, lining: { pattern: "waves" }, confetti: "art", scratch: { under: "date" } });
  assert.ok(a.id, JSON.stringify(a));
  const auth = { authorization: `Bearer ${a.editKey}` };
  const got = async () => (await (await letter.GET(req("GET", undefined, auth), at(a.id))).json()).card;
  assert.deepEqual((await got()).closure, { type: "zip", metal: "silver" });
  assert.deepEqual((await got()).lining, { pattern: "waves" });
  assert.equal((await got()).confetti, "art");
  assert.deepEqual((await got()).scratch, { under: "date" });

  const r = await letter.PATCH(req("PATCH", { lining: null, confetti: null, scratch: null, closure: { type: "ribbon", cloth: "twine" } }, auth), at(a.id));
  assert.equal(r.status, 200, await r.clone().text());
  const after = await got();
  assert.equal(after.lining, undefined);
  assert.equal(after.confetti, undefined);
  assert.equal(after.scratch, undefined);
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
    closure: { type: "zip", charm: { type: "image", src: bad } }, lining: { image: bad }, scratch: { under: { image: bad } },
    envelope: { blocks: { "front-tr": { id: "front-tr", type: "stamp", stamp: "castle", image: bad } } },
  });
  assert.ok(a.id, JSON.stringify(a));
  const saved = await store.loadCard(a.id);
  assert.equal(saved.closure.charm, undefined);
  assert.deepEqual(saved.lining, { pattern: "art" });
  assert.equal(saved.scratch.under, "art");
  const stamp = saved.envelope.blocks["front-tr"];
  assert.equal(stamp.image, undefined);
  assert.equal(stamp.art, true);
});
