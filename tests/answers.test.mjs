// Hearing back: the owner's answer reaches the guest by email, the guest's reaches the owner, a key in the fragment of
// every notice opens the exchange on any device, the envelope a reply goes in, and agents answering. Emails go to the
// local outbox (.data/outbox).
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";

const here = process.cwd(), dir = mkdtempSync(join(tmpdir(), "me-"));
symlinkSync(join(here, "migrations"), join(dir, "migrations"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true, force: true }); setTimeout(() => process.exit(), 200).unref(); });
Object.assign(process.env, { DATABASE_URL: "local", EMAIL_OUTBOX: "on", EMAIL_DAILY_CAP: "1000", EMAIL_SECRET: "", ACCOUNT_SECRET: "", RESEND_API_KEY: "" });

const fake = process.env.FAKE_BLOB ? (await import("./blob.mjs")).blobs : null;
const { inDb, dbFiles } = await import("./stored.mjs");
const next = await import("./next.mjs");
const api = (p) => import(`../src/app/api/${p}/route.ts`);
const [publish, reply, owner, status, v1Replies, v1Answer, mcp] = await Promise.all([
  "publish", "reply", "card/[id]/replies/[reply]", "card/[id]/replies", "v1/letters/[id]/replies", "v1/letters/[id]/replies/[thread]", "mcp"].map(api));
const sending = await import("../src/lib/email/sending.server.ts");

const realNow = Date.now, HOUR = 3600_000;
beforeEach(() => { Date.now = realNow; next.left.length = 0; next.newBrowser(); });
const at = (ms) => { const t = realNow() + ms; Date.now = () => t; };

let n = 0;
const ip = () => `10.${(++n >> 8) & 255}.${n & 255}.7`;
const req = (method, body, { headers = {}, from = ip(), url = "http://localhost/x" } = {}) => new Request(url, {
  method, headers: { host: "localhost", origin: "http://localhost", "x-forwarded-for": from, "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
});
const on = (p) => ({ params: Promise.resolve(p) });
const ANA = "ana001";
const guests = [{ id: ANA, name: "Ana" }];
const card = (more = {}) => ({ v: 1, lang: "es", kind: "letter", style: "parchment", seal: "icon:heart", sealShape: "round", blocks: [{ id: "h1", type: "heading", text: "Querida Ana", size: "xl", italic: false }, { id: "s1", type: "signature", text: "Vera" }, { id: "r1", type: "reply" }], ...more });
const withWhatsApp = () => card({ blocks: [...card().blocks, { id: "v1", type: "rsvp", collect: true, channel: "whatsapp", contacts: { whatsapp: "+34 600 111 222", sms: "", email: "" }, interactive: true }] });
const pub = async (c = card()) => { const r = await publish.POST(req("POST", { card: c, guests })); assert.equal(r.status, 200); return r.json(); };
const token = () => crypto.randomUUID().replaceAll("-", "") + "abcdef";
const write = (id, auth, o = {}) => reply.POST(req("POST", { id, ...auth, n: 0, text: "Hola, Vera", name: "Ana", ...o }));
const read = (id, headers) => reply.GET(req("GET", undefined, { url: `http://localhost/api/reply?id=${id}`, headers }));
const ask = (id, headers, email) => reply.PATCH(req("PATCH", { email }, { url: `http://localhost/api/reply?id=${id}`, headers }));
const answer = (id, key, th, body) => owner.POST(req("POST", { n: 1, text: "Gracias, Ana", name: "Vera", ...body }, { headers: { "x-edit-key": key } }), on({ id, reply: th }));
const threads = async (id, key) => (await (await status.GET(req("GET", undefined, { headers: { "x-edit-key": key } }), on({ id }))).json()).letters;
const words = (l) => l.card.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n");
const mails = (to) => { try { return readdirSync(join(dir, ".data/outbox")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, ".data/outbox", f)))).filter((m) => m.to === to).sort((a, b) => b.at - a.at); } catch { return []; } };
const work = async () => { for (const w of next.left.splice(0)) await (typeof w === "function" ? w() : w); };
const keyIn = (m) => /answer#k=(r[0-9a-f]{20}\.[A-Za-z0-9_-]{32})/.exec(JSON.stringify(m))?.[1];
const keyOf = (link) => /#k=(.+)$/.exec(link)[1];
const stored = async (p) => { if (inDb && p !== "outbox") return (await dbFiles(p)).map((f) => f.text); if (fake) return [...fake].filter(([k]) => k.startsWith(p)).map(([, v]) => Buffer.from(v.body).toString()); try { return readdirSync(join(dir, ".data", p)).map((f) => readFileSync(join(dir, ".data", p, f), "utf8")); } catch { return []; } };

test("the owner answers: the guest is emailed at the address in the list, once an hour, and the key opens and answers it anywhere", async () => {
  const p = await pub(), t = token(), email = `ana${++n}@example.com`;
  assert.equal((await write(p.id, { token: t, g: ANA })).status, 204);
  const [th] = await threads(p.id, p.key);
  assert.deepEqual([th.last, typeof th.at], ["guest", "number"]);
  const r = await answer(p.id, p.key, th.id, { email });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { notified: "email" });
  const [m] = mails(email), all = JSON.stringify(m);
  assert.equal(m.subject, "Te han contestado");
  assert.equal(/Gracias, Ana|Hola, Vera/.test(all), false, "not a word of the letters");
  const k = keyIn(m);
  assert.ok(k, "a key, in the fragment");
  assert.equal(all.includes(p.key), false);
  // another device: no token, only the key
  const got = await (await read(p.id, { "x-reply-key": k })).json();
  assert.deepEqual([got.me, got.write, got.letters.map(words)], ["guest", true, ["Hola, Vera", "Gracias, Ana"]]);
  assert.equal(got.thread, undefined, "the guest isn't told the exchange's id");
  assert.equal((await write(p.id, { k }, { n: 2, text: "Desde el móvil" })).status, 204);
  assert.deepEqual((await (await read(p.id, { "x-reply-token": t })).json()).letters.map(words).at(-1), "Desde el móvil", "the same exchange");
  // the next answer within the hour: no second email
  assert.deepEqual(await (await answer(p.id, p.key, th.id, { n: 3, email })).json(), { notified: null });
  assert.equal(mails(email).length, 1);
  at(1.1 * HOUR);
  assert.equal((await write(p.id, { k }, { n: 4, text: "Otra" })).status, 204);
  assert.deepEqual(await (await answer(p.id, p.key, th.id, { n: 5, email })).json(), { notified: "email" });
  assert.equal(mails(email).length, 2);
});

test("keys: one exchange, one letter, the right side; wrong ones say nothing; few are kept", async () => {
  const p = await pub(), other = await pub(), t = token();
  await write(p.id, { token: t, g: ANA });
  const [th] = await threads(p.id, p.key);
  const { link } = await (await answer(p.id, p.key, th.id, { link: true })).json();
  assert.match(link, new RegExp(`/c/${p.id}/answer#k=${th.id}\\.`));
  const k = keyOf(link);
  for (const bad of [`${th.id}.${"x".repeat(32)}`, `r${"0".repeat(20)}.${k.slice(22)}`, k.slice(0, -1), "", "nonsense"]) assert.equal((await read(p.id, { "x-reply-key": bad })).status, 404, bad);
  assert.equal((await read(other.id, { "x-reply-key": k })).status, 404, "a key is good for one letter");
  assert.equal((await read(p.id, { "x-reply-key": k, "x-reply-token": t })).status, 404, "one or the other");
  // only hashes at rest
  assert.equal((await stored("replies")).join("").includes(k.slice(22)), false);
  // newest few: the first stops working
  for (let i = 0; i < 6; i++) await (await answer(p.id, p.key, th.id, { n: 1, link: true })).json().catch(() => null);
  await write(p.id, { token: t }, { n: 2, text: "otra" });
  for (let i = 0; i < 6; i++) await answer(p.id, p.key, th.id, { n: 3, link: true });
  assert.equal((await read(p.id, { "x-reply-key": k })).status, 404);
});

test("the guest leaves an address to hear back: kept sealed, used once the owner answers, gone with the exchange", async () => {
  const p = await pub(), t = token(), email = `leo${++n}@example.com`;
  await write(p.id, { token: t }); // the link for everybody: we know nothing of them
  assert.equal((await ask(p.id, { "x-reply-token": t }, "not an address")).status, 400);
  assert.equal((await ask(p.id, { "x-reply-token": token() }, email)).status, 404);
  assert.equal((await ask(p.id, { "x-reply-token": t }, email)).status, 204);
  assert.equal((await stored("replies")).join("").includes(email), false, "sealed");
  const [th] = await threads(p.id, p.key);
  // an address the host sends for somebody on the shared link isn't used: it's not theirs to say
  const r = await (await answer(p.id, p.key, th.id, { email: `else${n}@example.com` })).json();
  assert.deepEqual(r, { notified: "email" });
  assert.equal(mails(email).length, 1);
  assert.equal(mails(`else${n}@example.com`).length, 0);
  assert.ok(keyIn(mails(email)[0]));
  assert.equal((await owner.DELETE(req("DELETE", undefined, { headers: { "x-edit-key": p.key } }), on({ id: p.id, reply: th.id }))).status, 204);
  assert.equal((await stored("replies")).join("").includes("ask"), false);
});

test("the owner hears without an account at the address they sent invitations from, with a key that only reads", async () => {
  const p = await pub(), host = `vera${++n}@example.com`;
  const sent = await sending.sendToGuests({ id: p.id, card: card(), guests, kind: "invite", ip: ip(), host: { name: "Vera", address: host }, to: [{ id: ANA, email: `ana${n}@example.com` }] });
  assert.equal(sent[ANA], "sent");
  assert.equal((await stored("mail/sent")).join("").includes(host), false, "sealed");
  await write(p.id, { token: token(), g: ANA }); await work();
  const [m] = mails(host);
  assert.equal(m?.subject, "Tienes una carta");
  const k = keyIn(m), got = await (await read(p.id, { "x-reply-key": k })).json();
  assert.deepEqual([got.me, got.write, typeof got.thread], ["host", false, "string"]);
  assert.equal((await write(p.id, { k }, { n: 1 })).status, 404, "the owner's key doesn't write as the guest");
  assert.equal((await ask(p.id, { "x-reply-key": k }, "x@example.com")).status, 404);
});

test("a letter that answers on WhatsApp: the guest gets a link for its owner after sending; one that doesn't, nothing", async () => {
  const p = await pub(withWhatsApp()), q = await pub();
  const r = await write(p.id, { token: token(), g: ANA });
  assert.equal(r.status, 200);
  const { link } = await r.json(), got = await (await read(p.id, { "x-reply-key": keyOf(link) })).json();
  assert.equal(got.me, "host");
  assert.equal((await write(q.id, { token: token() })).status, 204);
});

test("the envelope a reply goes in: the letter's own, or one of a few, and the paper stays", async () => {
  const p = await pub(), t = token();
  await write(p.id, { token: t, g: ANA }, { cover: "night" });
  assert.equal((await write(p.id, { token: token() }, { cover: "purple" })).status, 400);
  const [th] = await threads(p.id, p.key);
  await answer(p.id, p.key, th.id, {});
  const { letters } = await (await read(p.id, { "x-reply-token": t })).json();
  assert.deepEqual([letters[0].card.style, letters[0].card.custom?.envelope, letters[0].card.closure?.type], ["parchment", "#26324a", "sticker"]);
  assert.deepEqual([letters[1].card.style, letters[1].card.custom?.envelope, letters[1].card.closure], ["parchment", undefined, undefined]);
});

test("agents: list what waits for an answer, answer it over MCP and REST, and get how the guest heard", async () => {
  const p = await pub(), t = token(), auth = { authorization: `Bearer ${p.key}` };
  await write(p.id, { token: t, g: ANA });
  const call = async (name, args) => { const b = await (await mcp.POST(new Request("http://localhost/api/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": ip() }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) }))).text(); return JSON.parse(b.startsWith("{") ? b : b.split("\n").find((l) => l.startsWith("data:")).slice(5)).result; };
  const list = async (args) => JSON.parse((await call("list_replies", { id: p.id, editKey: p.key, ...args })).content[0].text).untrusted.replies;
  const [waiting] = await list({ new: true });
  assert.equal(waiting.waiting, true);
  assert.equal((await list({ since: new Date(Date.now() + 60_000).toISOString() })).length, 0);
  const email = `mcp${n}@example.com`;
  const out = await call("answer_reply", { id: p.id, editKey: p.key, reply: waiting.id, text: "Te esperamos", name: "Vera", email, phone: "+34 600 000 001" });
  assert.ok(!out.isError, out.content[0].text);
  const r = JSON.parse(out.content[0].text);
  assert.deepEqual([r.ok, r.notified], [true, "email"]);
  assert.match(r.whatsapp, /^https:\/\/wa\.me\/34600000001\?text=.*answer%23k%3Dr/);
  assert.equal(mails(email).length, 1);
  assert.deepEqual(await list({ new: true }), []);
  const again = await call("answer_reply", { id: p.id, editKey: p.key, reply: waiting.id, text: "Otra", name: "Vera" });
  assert.ok(again.isError && /yours/.test(again.content[0].text));
  assert.ok((await call("answer_reply", { id: p.id, editKey: "x".repeat(32), reply: waiting.id, text: "x", name: "x" })).isError);
  // REST, the same
  await write(p.id, { token: t }, { n: 2, text: "¿Llevo algo?" });
  const got = await (await v1Replies.GET(req("GET", undefined, { url: `http://localhost/x?new=1`, headers: auth }), on({ id: p.id }))).json();
  assert.equal(got.untrusted.replies.length, 1);
  const rest = await v1Answer.POST(req("POST", { text: "Nada", name: "Vera" }, { headers: auth }), on({ id: p.id, thread: waiting.id }));
  assert.equal(rest.status, 200);
  assert.deepEqual(await rest.json(), { ok: true, notified: null });
  assert.equal((await v1Answer.POST(req("POST", { text: "Nada", name: "Vera" }, { headers: { authorization: "Bearer nope" } }), on({ id: p.id, thread: waiting.id }))).status, 403);
  assert.equal((await v1Answer.POST(req("POST", { text: "Nada", name: "Vera" }, { headers: auth }), on({ id: p.id, thread: "r00000000000000000000" }))).status, 404);
  assert.equal((await v1Replies.GET(req("GET", undefined, { url: `http://localhost/x?since=yesterday`, headers: auth }), on({ id: p.id }))).status, 400);
});
