// What goes inside a letter beyond words: bold, the signature's hand, videos and surprises. Created through the REST
// API and through MCP, as an agent would, and read back. Letters from before keep their shape. On both stores.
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
const catalogRoute = await import("../src/app/api/v1/catalog/route.ts");
const upload = await import("../src/app/api/upload/route.ts");
const file = await import("../src/app/api/file/[name]/route.ts");
const mcp = await import("../src/app/api/mcp/route.ts");
const { Card } = await import("../src/lib/model.ts");
const { runs, plain, toggleBold } = await import("../src/lib/rich.ts");
const { videoSource } = await import("../src/lib/video.ts");
const { isEmpty, newBlock } = await import("../src/lib/blocks.ts");
const { picturesOf } = await import("../src/lib/pictures.ts");
const { musicEmbed } = await import("../src/lib/actions.ts");
const { clipOf, clock, linkStart, readClock } = await import("../src/lib/music.ts");

let ip = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", {
  method, headers: { "x-forwarded-for": `10.1.${++ip >> 8}.${ip & 255}`, ...(body instanceof FormData ? {} : { "content-type": "application/json" }), ...headers },
  body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const read = async (id, key) => (await (await letter.GET(req("GET", undefined, { authorization: `Bearer ${key}` }), at(id))).json()).card;
const tool = async (name, args) => {
  const r = await mcp.POST(new Request("http://localhost/api/mcp", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": `10.8.0.${++ip & 255}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  }));
  const body = await r.text();
  const json = JSON.parse(body.startsWith("{") ? body : body.split("\n").find((l) => l.startsWith("data:")).slice(5));
  return { error: !!(json.error || json.result?.isError), text: json.result?.content?.[0]?.text ?? JSON.stringify(json.error) };
};

// the smallest MP4 header a sniff accepts: a box of type ftyp
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(200, 1)]);
const send = async (bytes, type) => {
  const form = new FormData();
  form.set("file", new Blob([bytes], { type }), "v");
  return upload.POST(req("POST", form));
};

const blocks = [
  { type: "heading", text: "Para ti" },
  { type: "text", text: "Te espero a las **nueve**, {name}." },
  { type: "video", src: "https://youtu.be/aqz-KE-bpKQ", autoplay: true },
  { type: "surprise", content: "code", code: "BIENVENIDA20", text: "20 % en tu próxima compra" },
  { type: "surprise", content: "link", href: "https://example.com/regalo", icon: "🎟️" },
  { type: "signature", text: "Ana", line: true, name: "Ana García" },
];

test("bold: **words** are bold runs, everything else is the text as typed", () => {
  assert.deepEqual(runs("a **b** c"), [{ text: "a ", bold: false }, { text: "b", bold: true }, { text: " c", bold: false }]);
  assert.deepEqual(runs("2 ** 3 and ** x"), [{ text: "2 ** 3 and ** x", bold: false }]); // only spaces inside: not bold
  assert.equal(plain("Hola **{name}**!"), "Hola {name}!");
  assert.deepEqual(toggleBold("hola mundo", 5, 10), { text: "hola **mundo**", start: 7, end: 12 });
  assert.deepEqual(toggleBold("hola **mundo**", 7, 12), { text: "hola mundo", start: 5, end: 10 });
  assert.deepEqual(toggleBold("hola mundo ", 4, 11), { text: "hola **mundo** ", start: 7, end: 12 }); // spaces stay outside
});

test("videos: YouTube and Vimeo links and our own files play; any other address is nothing", () => {
  assert.deepEqual(videoSource("https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3"), { kind: "youtube", id: "aqz-KE-bpKQ" });
  assert.deepEqual(videoSource("https://youtube.com/shorts/aqz-KE-bpKQ"), { kind: "youtube", id: "aqz-KE-bpKQ" });
  assert.deepEqual(videoSource("https://vimeo.com/76979871"), { kind: "vimeo", id: "76979871" });
  assert.deepEqual(videoSource("/api/file/abc123.mp4"), { kind: "file", src: "/api/file/abc123.mp4" });
  for (const no of ["/api/file/abc123.jpg", "https://example.com/v.mp4", "javascript:alert(1)", ""]) assert.equal(videoSource(no), null, no);
});

test("letters from before keep their look: a signature without hand, and every old block, parse as they were", () => {
  const old = Card.parse({ v: 1, lang: "es", kind: "letter", style: "parchment", blocks: [{ id: "s", type: "signature", text: "Vera" }, { id: "t", type: "text", text: "2 * 3 = 6" }] });
  assert.deepEqual(old.blocks[0], { id: "s", type: "signature", text: "Vera" });
  assert.equal(old.blocks[1].text, "2 * 3 = 6");
  assert.equal(newBlock("signature").hand, true); // new ones are signed by hand
});

test("an empty or unplayable video or surprise is empty; a wrapped one shows in an image, a bare video file doesn't", () => {
  const card = Card.parse({ v: 1, lang: "es", kind: "letter", style: "parchment", blocks: [] });
  assert.equal(isEmpty({ ...newBlock("video") }, card), true);
  assert.equal(isEmpty({ ...newBlock("video"), src: "https://example.com/v.mp4" }, card), true);
  assert.equal(isEmpty({ ...newBlock("video"), src: "/api/file/a.mp4" }, card, true), true);
  assert.equal(isEmpty({ ...newBlock("video"), src: "/api/file/a.mp4", poster: "/api/file/a.jpg" }, card, true), false);
  assert.equal(isEmpty({ ...newBlock("surprise") }, card), true);
  assert.equal(isEmpty({ ...newBlock("surprise"), code: "X1" }, card, true), false);
  assert.equal(isEmpty({ ...newBlock("surprise"), content: "link", code: "X1" }, card), true); // only the field its content uses
});

test("REST: a letter with bold, a video, surprises and a signed name is created and read back as sent", async () => {
  const r = await letters.POST(req("POST", { lang: "es", style: "parchment", blocks, guests: [{ name: "Lucía" }] }));
  const made = await r.json();
  assert.equal(r.status, 201, JSON.stringify(made));
  const card = await read(made.id, made.editKey);
  const by = (type) => card.blocks.filter((b) => b.type === type);
  assert.equal(by("text")[0].text, "Te espero a las **nueve**, {name}.");
  assert.deepEqual({ ...by("video")[0], id: undefined }, { id: undefined, type: "video", src: "https://youtu.be/aqz-KE-bpKQ", autoplay: true });
  assert.equal(by("surprise")[0].code, "BIENVENIDA20");
  assert.equal(by("surprise")[1].content, "link");
  assert.equal(by("surprise")[1].icon, "🎟️");
  assert.equal(by("surprise")[0].icon, undefined); // the gift, as before
  assert.deepEqual([by("signature")[0].hand, by("signature")[0].line, by("signature")[0].name], [true, true, "Ana García"]);
});

test("REST: a video that can't play is kept and the agent is told how to fix it", async () => {
  const made = await (await letters.POST(req("POST", { lang: "en", blocks: [{ type: "text", text: "x" }, { type: "video", src: "https://example.com/clip.mp4" }] }))).json();
  assert.ok(made.warnings?.some((w) => /YouTube or Vimeo/.test(w)), JSON.stringify(made.warnings));
});

test("a part of a song: YouTube plays from start to end; other players play the song as it is", () => {
  assert.equal(musicEmbed("https://youtu.be/dQw4w9WgXcQ?t=43", { start: 43, end: 73 }), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=43&end=73");
  assert.equal(musicEmbed("https://music.youtube.com/watch?v=dQw4w9WgXcQ", {}), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(musicEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ", { start: 50, end: 40 }), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=50"); // an end before the start is no end
  assert.equal(musicEmbed("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", { start: 43, end: 73 }), "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC");
  assert.equal(musicEmbed("https://www.youtube.com/channel/x"), null);
  assert.deepEqual([linkStart("https://youtu.be/dQw4w9WgXcQ?t=43"), linkStart("https://youtube.com/watch?v=dQw4w9WgXcQ&t=1m15s"), linkStart("https://youtu.be/dQw4w9WgXcQ")], [43, 75, null]);
  assert.deepEqual(["0:45", "45", "1.15", "1:02:03", "1:75", "a"].map(readClock), [45, 45, 75, 3723, null, null]);
  assert.deepEqual([clock(45), clock(75), clock(3723)], ["0:45", "1:15", "1:02:03"]);
  assert.equal(clipOf({}), null);
});

test("REST and MCP: a song plays only its chorus; a part of a Spotify or SoundCloud link, or one that ends first, is refused", async () => {
  const song = { type: "music", href: "https://youtu.be/dQw4w9WgXcQ", start: 43, end: 73 };
  const made = await (await letters.POST(req("POST", { lang: "en", blocks: [{ type: "text", text: "x" }, song] }))).json();
  assert.equal(made.warnings, undefined, JSON.stringify(made.warnings));
  const card = await read(made.id, made.editKey);
  assert.deepEqual([card.blocks[1].start, card.blocks[1].end], [43, 73]);
  const spotify = await letters.POST(req("POST", { lang: "en", blocks: [{ type: "music", href: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", start: 43, end: 73 }] }));
  assert.equal(spotify.status, 400);
  assert.equal((await spotify.json()).error.code, "song_part_youtube_only");
  const sc = await tool("create_letter", { lang: "en", blocks: [{ type: "music", href: "https://soundcloud.com/forss/flickermood", start: 43 }] });
  assert.equal(sc.error, true);
  assert.match(sc.text, /only from a YouTube link/);
  const backwards = await tool("update_letter", { id: made.id, editKey: made.editKey, blocks: [{ ...song, start: 80, end: 70 }] });
  assert.equal(backwards.error, true);
  assert.match(backwards.text, /ends \(70 s\) before it starts/);
  // without a part, Spotify plays as it always did
  const whole = await letters.POST(req("POST", { lang: "en", blocks: [{ type: "music", href: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" }] }));
  assert.equal(whole.status, 201);
  const c = await (await catalogRoute.GET()).json();
  assert.equal(c.blocks.find((b) => b.type === "music").example.start, 43);
});

test("REST: an unknown surprise content is refused with the schema's words", async () => {
  const r = await letters.POST(req("POST", { lang: "en", blocks: [{ type: "surprise", content: "coupon", code: "X" }] }));
  assert.equal(r.status, 400);
});

test("MCP: create_letter and update_letter take the same blocks", async () => {
  const made = await tool("create_letter", { lang: "en", style: "minimal", blocks });
  assert.equal(made.error, false, made.text);
  const { id, editKey } = JSON.parse(made.text);
  const changed = await tool("update_letter", { id, editKey, blocks: [{ type: "surprise", content: "video", src: "https://vimeo.com/76979871", text: "Watch", icon: "🦄" }, { type: "signature", text: "Bo", hand: false }] });
  assert.equal(changed.error, false, changed.text);
  const card = await read(id, editKey);
  assert.deepEqual(card.blocks.map((b) => [b.type, b.content ?? b.hand]), [["surprise", "video"], ["signature", false]]);
  assert.equal(card.blocks[0].icon, "🦄");
});

test("the catalog and schema list video and surprise, with examples that are filled in", async () => {
  const c = await (await catalogRoute.GET()).json();
  const of = (t) => c.blocks.find((b) => b.type === t);
  assert.equal(of("video").example.src, "https://youtu.be/aqz-KE-bpKQ");
  assert.equal(of("surprise").example.code, "WELCOME20");
  assert.equal(of("surprise").example.icon, "gift");
  assert.match(JSON.stringify(of("surprise")), /icon/);
  assert.match(c.text, /\*\*double asterisks\*\*/);
  assert.ok(c.surprise && c.video && c.signature);
});

test("a short video uploads, plays in ranges, and counts as one of the letter's files; anything else is refused", async () => {
  const r = await send(MP4, "video/mp4");
  assert.equal(r.status, 200);
  const { src } = await r.json();
  assert.match(src, /^\/api\/file\/[\w-]+\.mp4$/);
  const name = src.split("/").pop();
  const whole = await file.GET(req("GET"), { params: Promise.resolve({ name }) });
  assert.equal(whole.headers.get("content-type"), "video/mp4");
  const part = await file.GET(req("GET", undefined, { range: "bytes=0-9" }), { params: Promise.resolve({ name }) });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), `bytes 0-9/${MP4.length}`);
  assert.equal((await part.arrayBuffer()).byteLength, 10);
  assert.deepEqual(picturesOf({ blocks: [{ type: "video", src, poster: "/api/file/still.jpg" }, { type: "surprise", content: "code", src: "/api/file/x.jpg" }] }), [name, "still.jpg"]);
  assert.equal((await send(Buffer.alloc(100, 7), "video/mp4")).status, 400); // says mp4, isn't
  assert.equal((await send(Buffer.concat([MP4, Buffer.alloc(4 * 1024 * 1024)]), "video/mp4")).status, 413);
});
