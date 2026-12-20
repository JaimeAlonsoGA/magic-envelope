// A photo framed in its letter: the whole picture is kept, and the block says its shape, size, the point kept in view
// and how close. The same fields through the REST API and MCP. Letters from before keep their look.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-"));
process.chdir(dir); // .data/ goes here
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true }); });

const letters = await import("../src/app/api/v1/letters/route.ts");
const letter = await import("../src/app/api/v1/letters/[id]/route.ts");
const upload = await import("../src/app/api/upload/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");
const catalogRoute = await import("../src/app/api/v1/catalog/route.ts");
const { Card } = await import("../src/lib/model.ts");
const { framed, focusOf, pan, shapeFor, sizeOf, clampZoom } = await import("../src/lib/framing.ts");

let ip = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.3.${++ip >> 8}.${ip & 255}`, ...(body instanceof FormData ? {} : { "content-type": "application/json" }), ...headers },
  body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const read = async (id, key) => (await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${key}` }), at(id))).json()).card;
const tool = async (name, args) => {
  const r = await mcp.POST(new Request("http://localhost/api/mcp", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": `10.9.0.${++ip & 255}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  }));
  const body = await r.text();
  const json = JSON.parse(body.startsWith("{") ? body : body.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return { error: !!(json.error || json.result?.isError), text: json.result?.content?.[0]?.text ?? JSON.stringify(json.error) };
};
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const picture = async () => { const f = new FormData(); f.set("file", new Blob([PNG], { type: "image/png" }), "a.png"); return (await (await upload.POST(req("POST", f))).json()).src; };

test("the point it is held at stays in view; no zoom and the centre add nothing to the page", () => {
  assert.deepEqual(framed({}), { objectPosition: "50% 50%" });
  assert.deepEqual(framed({ focus: { x: 30, y: 20 }, zoom: 2 }), { objectPosition: "30% 20%", transform: "scale(2)", transformOrigin: "30% 20%" });
  // a 3:4 picture in a 16:9 frame 320 wide: dragging it up 18 px shows more of its bottom
  const f = pan({ x: 50, y: 50 }, 1, { dx: 0, dy: -18 }, { w: 320, h: 180 }, { w: 1200, h: 1600 });
  assert.equal(f.x, 50); // nothing to move across: it fills the width exactly
  assert.ok(f.y > 50 && f.y < 60, String(f.y));
  assert.deepEqual(pan({ x: 1, y: 99 }, 1, { dx: 500, dy: -500 }, { w: 320, h: 180 }, { w: 1200, h: 1600 }), { x: 1, y: 100 }); // never off the edge, and across there is nothing to move
  assert.equal(clampZoom(9), 4);
  assert.equal(clampZoom(0.2), 1);
});

test("a photo comes framed well: a face off the middle is found, a plain picture stays centred, one standing up stands up", () => {
  const w = 40, h = 60, px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) px.set([140, 190, 230, 255], i * 4); // sky
  for (let y = 8; y < 20; y++) for (let x = 6; x < 16; x++) px.set([235, 190, 160, 255], (y * w + x) * 4); // a face, up and to the left
  const f = focusOf(px, w, h);
  assert.ok(f.x < 40 && f.y < 40, JSON.stringify(f));
  assert.deepEqual(focusOf(new Uint8ClampedArray(w * h * 4).fill(200), w, h), { x: 50, y: 50 });
  assert.equal(shapeFor("wide", 1200, 1600), "tall");
  assert.equal(shapeFor("wide", 1600, 1200), "wide");
  assert.equal(shapeFor("round", 1200, 1600), "round"); // a shape someone chose stays
  assert.equal(sizeOf({ shape: "round" }), "m");
  assert.equal(sizeOf({ shape: "wide" }), "l");
});

test("letters from before keep their look: an image block with only a shape is unchanged", () => {
  const old = Card.parse({ v: 1, lang: "es", kind: "letter", style: "parchment", blocks: [{ id: "i", type: "image", src: "/api/file/a.jpg", shape: "round" }] });
  assert.deepEqual(old.blocks[0], { id: "i", type: "image", src: "/api/file/a.jpg", shape: "round" });
});

test("REST: an image is created and changed framed, and a framing out of range is refused", async () => {
  const src = await picture();
  const r = await letters.POST(req("POST", { lang: "es", blocks: [{ type: "heading", text: "Hola" }, { type: "image", src, shape: "tall", size: "m", focus: { x: 40, y: 25 }, zoom: 1.5 }] }));
  const made = await r.json();
  assert.equal(r.status, 201, JSON.stringify(made));
  const img = (await read(made.id, made.editKey)).blocks.find((b) => b.type === "image");
  assert.deepEqual({ shape: img.shape, size: img.size, focus: img.focus, zoom: img.zoom }, { shape: "tall", size: "m", focus: { x: 40, y: 25 }, zoom: 1.5 });
  assert.equal(img.src, src); // the picture itself is the one uploaded, whole

  const bad = await letters.POST(req("POST", { lang: "es", blocks: [{ type: "image", src, zoom: 9 }] }));
  assert.equal(bad.status, 400);
  const off = await letters.POST(req("POST", { lang: "es", blocks: [{ type: "image", src, focus: { x: 120, y: 0 } }] }));
  assert.equal(off.status, 400);
});

test("MCP: the same fields, and the catalog says how to frame", async () => {
  const src = await picture();
  const made = await tool("create_letter", { lang: "en", blocks: [{ type: "text", text: "x" }, { type: "image", src, shape: "photo" }] });
  assert.equal(made.error, false, made.text);
  const { id, editKey } = JSON.parse(made.text);
  const changed = await tool("update_letter", { id, editKey, blocks: [{ type: "image", src, shape: "round", size: "s", focus: { x: 50, y: 30 }, zoom: 2 }] });
  assert.equal(changed.error, false, changed.text);
  const img = (await read(id, editKey)).blocks[0];
  assert.deepEqual({ shape: img.shape, size: img.size, focus: img.focus, zoom: img.zoom }, { shape: "round", size: "s", focus: { x: 50, y: 30 }, zoom: 2 });
  const cat = await (await catalogRoute.GET(req("GET"))).json();
  assert.match(cat.framing, /focus/);
  assert.equal(cat.blocks.find((b) => b.type === "image").example.shape, "tall");
});
