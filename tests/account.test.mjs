// Accounts: pictures that are replaced or never used, deletions that stop halfway, edit links turned off during a
// save, codes nobody else can use up, and who an email says it's from. On both stores, like delete.test.mjs.
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";

const here = process.cwd(), dir = mkdtempSync(join(tmpdir(), "me-"));
symlinkSync(join(here, "migrations"), join(dir, "migrations"));
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true, force: true }); setTimeout(() => process.exit(), 200).unref(); });
Object.assign(process.env, { DATABASE_URL: "local", EMAIL_OUTBOX: "on", EMAIL_DAILY_CAP: "1000", EMAIL_SECRET: "", ACCOUNT_SECRET: "", RESEND_API_KEY: "" });

const fake = process.env.FAKE_BLOB ? await import("./blob.mjs") : null;
const { inDb, dbDown } = await import("./stored.mjs");
const next = await import("./next.mjs");
const api = (p) => import(`../src/app/api/${p}/route.ts`);
const [publish, cardRoute, upload, file, code, session, account, letterRoute, lockRoute, stop, send, hostCode, confirm, report, pictures] = await Promise.all([
  "publish", "card/[id]", "upload", "file/[name]", "account/code", "account/session", "account", "account/letters/[id]", "account/letters/[id]/lock", "email/stop", "email/send", "email/code", "email/confirm", "email/report", "pictures"].map(api));
const store = await import("../src/lib/store.server.ts");
const { clean } = await import("../src/lib/cleanup.server.ts");
const { remove } = await import("../src/lib/records.server.ts");
const { hostName, plain } = await import("../src/lib/email/safe.ts");
const { caps } = await import("../src/lib/email/limits.ts");
const { db } = await import("../src/lib/account/db.server.ts");

const realNow = Date.now;
beforeEach(() => { Date.now = realNow; next.left.length = 0; });
const DAY = 24 * 3600_000;

let n = 0;
const ip = () => `10.${(++n >> 8) & 255}.${n & 255}.7`;
const req = (method, body, { headers = {}, from = ip(), url = "http://localhost/x" } = {}) => new Request(url, {
  method, headers: { host: "localhost", origin: "http://localhost", "x-forwarded-for": from, ...(body instanceof FormData ? {} : { "content-type": "application/json" }), ...headers },
  body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
});
const at = (id) => ({ params: Promise.resolve({ id }) });
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
/** `browser`: the id the app sends with what it uploads. */
const as = (browser) => ({ headers: browser ? { "x-browser": browser } : {} });
const picture = async (browser) => { const f = new FormData(); f.set("file", new Blob([PNG], { type: "image/png" }), "a.png"); return (await (await upload.POST(req("POST", f, as(browser)))).json()).src; };
const name = (src) => src.split("/").pop();
const there = async (src) => (await file.GET(req("GET"), { params: Promise.resolve({ name: name(src) }) })).status === 200;
const card = (text, ...srcs) => ({
  v: 1, lang: "en", kind: "birthday", style: "confetti", seal: "icon:cake", sealShape: "scallop",
  blocks: [{ id: "h1", type: "heading", text, size: "xl", italic: false }, ...srcs.map((src, i) => ({ id: `i${i}`, type: "image", src, shape: "wide" }))],
});
const pub = async (body) => (await publish.POST(req("POST", body))).json();
const save = async (id, letter, key = "", base = 0) => (await letterRoute.PUT(req("PUT", { base, letter: { updatedAt: 1, ...letter }, key }), at(id))).json();
const mails = (to) => readdirSync(join(dir, ".data/outbox")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, ".data/outbox", f)))).filter((m) => m.to === to).sort((a, b) => b.at - a.at);
const codeOf = (to) => mails(to)[0].subject.match(/\d{6}/)[0];
const ask = (email, from) => code.POST(req("POST", { email }, { from }));
const give = (email, c) => session.POST(req("POST", { email, code: c }));
const enter = async (email) => {
  const jar = next.newBrowser();
  assert.equal((await ask(email)).status, 204);
  assert.equal((await give(email, codeOf(email))).status, 200);
  return jar;
};
const someone = (w) => `${w}${++n}@example.com`;
/** Everything due by then happens, whatever the hour. */
const later = async (ms) => { const t = realNow() + ms; Date.now = () => t; await remove(["todo-last.json"]); const r = await clean(); Date.now = realNow; return r; };

test("a picture that is replaced goes a day later, and not before", async () => {
  const [a, b] = [await picture(), await picture()];
  const p = await pub({ card: card("x", a) });
  await pub({ card: card("x", b), id: p.id, key: p.key });
  await later(0);
  assert.ok(await there(a), "undoing still finds it");
  await later(1.2 * DAY);
  assert.deepEqual([await there(a), await there(b)], [false, true]);
});

test("a picture that came back, or that another letter shows, isn't cleared", async () => {
  const [a, b] = [await picture(), await picture()];
  const p = await pub({ card: card("x", a) }), q = await pub({ card: card("y", b) });
  await pub({ card: card("x", b), id: p.id, key: p.key });
  await pub({ card: card("x", a), id: p.id, key: p.key }); // undone
  await later(3 * DAY);
  assert.deepEqual([await there(a), await there(b)], [true, true]);
  await cardRoute.DELETE(req("DELETE", undefined, { headers: { "x-edit-key": q.key } }), at(q.id));
  assert.equal(await there(b), false);
});

test("an upload no letter uses goes after three months, unless a browser says it still has it", async () => {
  const [lost, draft] = [await picture(), await picture()];
  await later(80 * DAY);
  assert.deepEqual([await there(lost), await there(draft)], [true, true]);
  Date.now = () => realNow() + 80 * DAY;
  assert.equal((await pictures.POST(req("POST", { names: [name(draft), "never-existed.png"] }))).status, 204);
  await later(95 * DAY);
  assert.deepEqual([await there(lost), await there(draft)], [false, true]);
  await later(175 * DAY);
  assert.equal(await there(draft), false);
});

const VERA = "vera-------browser-01", EVE = "eve--------browser-02";
const drop = (p, keep, browser) => cardRoute.DELETE(req("DELETE", { keep }, { headers: { "x-edit-key": p.key, ...as(browser).headers } }), at(p.id));

test("a stranger can't take a picture from somebody's draft by using it and deleting their letter", async () => {
  for (const uploader of [VERA, undefined]) { // also one from before browsers said who they were
    const a = await picture(uploader), p = await pub({ card: card("x", a) });
    await drop(p, [name(a)], VERA); // a draft there still shows it
    const q = await (await publish.POST(req("POST", { card: card("mine now", a) }, as(EVE)))).json();
    await drop(q, [], EVE);
    assert.ok(await there(a));
    await later(80 * DAY);
    assert.ok(await there(a), "as long as a draft counts");
    // she publishes that draft, and deletes it: now it goes
    const r = await (await publish.POST(req("POST", { card: card("x", a) }, as(VERA)))).json();
    await drop(r, [], VERA);
    assert.equal(await there(a), false);
  }
});

test("having seen a picture isn't enough to keep it online after its host deletes it", async () => {
  const a = await picture(VERA), p = await pub({ card: card("x", a) });
  const say = (browser) => pictures.POST(req("POST", { names: [name(a)] }, as(browser)));
  assert.equal((await say(EVE)).status, 204);
  assert.equal((await say()).status, 204);
  const media = await api("v1/media");
  assert.equal((await media.POST(req("POST", { url: a }))).status, 200);
  await drop(p, [], VERA);
  assert.equal(await there(a), false);
});

test("nor by making a letter of one's own with it, opening it and asking to keep the picture", async () => {
  const [host, eve] = ["host-browser-00000001", "eve-browser-000000001"], src = await picture(host);
  const del = (p, browser, keep = []) => cardRoute.DELETE(req("DELETE", { keep }, { headers: { "x-edit-key": p.key, "x-browser": browser } }), at(p.id));
  const put = async (browser, body) => (await publish.POST(req("POST", body, as(browser)))).json();
  const p = await put(host, { card: card("x", src) }), q = await put(eve, { card: card("mine", src) }), r = await put(eve, { card: card("mine too", src) });
  await cardRoute.GET(req("GET", undefined, { headers: { "x-edit-key": q.key, "x-browser": eve } }), at(q.id));
  await pictures.POST(req("POST", { names: [name(src)] }, as(eve)));
  await put(eve, { card: card("without"), id: r.id, key: r.key, keep: [name(src)] });
  await del(q, eve, [name(src)]);
  await later(2 * DAY);
  assert.ok(await there(src));
  await del(p, host);
  assert.equal(await there(src), false);
});

test("a duplicate on a second device keeps its pictures when the first one deletes the letter", async () => {
  const [one, two] = ["first-device-00000001", "second-device-0000001"], src = await picture(one);
  const p = await (await publish.POST(req("POST", { card: card("x", src) }, as(one)))).json();
  const open = (browser) => cardRoute.GET(req("GET", undefined, { headers: { "x-edit-key": p.key, "x-browser": browser } }), at(p.id));
  assert.equal((await open(two)).status, 200);
  // saved from there too: its draft is the letter, and it can still keep the picture for another one
  await publish.POST(req("POST", { card: card("y", src), id: p.id, key: p.key }, as(two)));
  await pictures.POST(req("POST", { names: [name(src)] }, as(two)));
  await cardRoute.DELETE(req("DELETE", {}, { headers: { "x-edit-key": p.key, "x-browser": one } }), at(p.id));
  assert.ok(await there(src));
  // and one that only opened it, without a duplicate, doesn't keep anything
  const other = await picture(one), q = await (await publish.POST(req("POST", { card: card("x", other) }, as(one)))).json();
  await cardRoute.GET(req("GET", undefined, { headers: { "x-edit-key": q.key, "x-browser": two } }), at(q.id));
  await cardRoute.DELETE(req("DELETE", {}, { headers: { "x-edit-key": q.key, "x-browser": one } }), at(q.id));
  assert.equal(await there(other), false);
});

test("a picture a letter stops showing stays if another draft in that browser has it", async () => {
  const [a, b] = [await picture(), await picture()];
  const p = await pub({ card: card("x", a) });
  await publish.POST(req("POST", { card: card("x", b), id: p.id, key: p.key, keep: [name(a)] }, as(VERA)));
  await later(3 * DAY);
  assert.ok(await there(a));
  await later(95 * DAY);
  assert.equal(await there(a), false);
});

test("deleting everything takes what was uploaded and never used, and only what that browser uploaded", async () => {
  await enter(someone("host"));
  const [never, used, theirs, shared] = [await picture(VERA), await picture(VERA), await picture(EVE), await picture(VERA)];
  await save("draft00001", { card: card("x", used) });
  const other = await pub({ card: card("somebody else's", shared) });
  assert.equal((await account.DELETE(req("DELETE", { pictures: [never, used, theirs, shared].map(name) }, as(VERA)))).status, 204);
  assert.deepEqual([await there(never), await there(used), await there(theirs), await there(shared)], [false, false, true, true]);
  await drop(other, []);
  assert.equal(await there(shared), false);
});

test("deleting everything takes the pictures an earlier version showed, saved or published", async () => {
  await enter(someone("host"));
  const [a, b, c] = [await picture(), await picture(), await picture()];
  const p = await pub({ card: card("x", a) });
  const one = await save("draft00001", { card: card("x", a), publishedId: p.id }, p.key);
  await pub({ card: card("x", b), id: p.id });
  await save("draft00001", { card: card("x", b), publishedId: p.id }, "", one.v);
  await save("draft00002", { card: card("never published", c) });
  assert.equal((await account.DELETE(req("DELETE"))).status, 204);
  assert.deepEqual([await there(a), await there(b), await there(c), await store.loadCard(p.id)], [false, false, false, null]);
});

test("deleting one letter of an account keeps what another one, or a draft in that browser, still shows", async () => {
  await enter(someone("host"));
  const [both, draft, only] = [await picture(), await picture(), await picture()];
  const p = await pub({ card: card("x", both, draft, only) });
  await save("draft00001", { card: card("x", both, draft, only), publishedId: p.id }, p.key);
  await save("draft00002", { card: card("y", both) });
  await letterRoute.DELETE(req("DELETE", { keep: [name(draft)] }), at("draft00001"));
  assert.deepEqual([await there(both), await there(draft), await there(only)], [true, true, false]);
});

/** Breaks the store where letters are, whichever it is. */
const down = async (on) => { if (fake) fake.broken.on = on ? (n) => n.startsWith("cards/") : null; else if (inDb) await dbDown(on ? "cards/" : null); else chmodSync(join(dir, ".data/cards"), on ? 0o555 : 0o755); };

test("deleting everything with the store failing: the account closes, and the rest goes by itself", async () => {
  const email = someone("half");
  await enter(email);
  const src = await picture(), p = await pub({ card: card("x", src) });
  await save("draft00001", { card: card("x", src), publishedId: p.id }, p.key);
  await down(true);
  const r = await account.DELETE(req("DELETE"));
  assert.equal(r.status, 202);
  await down(false);
  assert.equal((await account.GET(req("GET"))).status, 401);
  // without anyone asking: first the work left after the answer, or else the next cleaning
  assert.equal(next.left.length >= 1, true);
  await Promise.all(next.left.splice(0).map((w) => w()));
  assert.deepEqual([await store.loadCard(p.id), await there(src)], [null, false]);
  assert.equal((await (await db()).query("select 1 from account where deleting_at is not null")).length, 0);
});

test("the same, when that work is lost too: the hourly cleaning finishes it", async () => {
  await enter(someone("half"));
  const p = await pub({ card: card("x") });
  await save("draft00001", { card: card("x"), publishedId: p.id }, p.key);
  const single = await pub({ card: card("alone") });
  await down(true);
  assert.equal((await account.DELETE(req("DELETE"))).status, 202);
  await assert.rejects(store.deleteCard(single.id, single.key));
  await down(false);
  next.left.length = 0;
  await (await db()).query("update account set deleting_at = now() - interval '1 hour' where deleting_at is not null");
  await later(3600_000);
  assert.deepEqual([await store.loadCard(p.id), await store.loadCard(single.id)], [null, null]);
});

test("turning off edit links wins over saves with the key", async () => {
  await enter(someone("locker"));
  for (let i = 0; i < 15; i++) {
    const id = `lock${String(i).padStart(6, "0")}`, p = await pub({ card: card("x") });
    await save(id, { card: card("x"), publishedId: p.id }, p.key);
    const mine = next.browser.jar;
    const others = Array.from({ length: 5 }, () => store.saveCard(p.id, card("by key"), p.key));
    const [l] = await Promise.all([lockRoute.POST(req("POST"), at(id)), ...others]);
    next.use(mine);
    assert.equal(l.status, 200);
    assert.ok(await store.isLocked(p.id));
    assert.equal(await store.saveCard(p.id, card("by key"), p.key), null);
    assert.equal(await store.loadCardForEdit(p.id, p.key), null);
  }
});

const [keyRoute, v1Key, mcp] = await Promise.all(["card/[id]/key", "v1/letters/[id]/key", "mcp"].map(api));
const renew = (id, key, to) => keyRoute.POST(req("POST", { key: to }, { headers: { "x-edit-key": key } }), at(id));
const reads = async (id, key) => (await cardRoute.GET(req("GET", undefined, { headers: { "x-edit-key": key } }), at(id))).status;
test("a new edit link for a letter that is in an account: only that account, and nobody is told it worked", async () => {
  const p = await pub({ card: card("x") }), nobody = new Map(), to = "n".repeat(32);
  const thief = await enter(someone("thief"));
  assert.equal((await save("thief00001", { card: card("x"), publishedId: p.id }, p.key)).v, 1);
  next.use(nobody);
  const r = await renew(p.id, p.key, to);
  assert.deepEqual([r.status, (await r.json()).error], [409, "account"]);
  assert.equal((await renew(p.id, "w".repeat(32), to)).status, 403, "a stranger isn't told whose it is");
  const a = await v1Key.POST(req("POST", undefined, { headers: { authorization: `Bearer ${p.key}` } }), at(p.id));
  assert.deepEqual([a.status, (await a.json()).error.code], [409, "saved_in_account"]);
  const m = await (await mcp.POST(req("POST", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "new_edit_key", arguments: { id: p.id, editKey: p.key } } }, { headers: { accept: "application/json, text/event-stream" } }))).text();
  assert.match(m, /only that account can make a new edit link/);
  assert.deepEqual([await reads(p.id, p.key), await reads(p.id, to)], [200, 403], "nothing changed");
  next.use(thief);
  assert.equal((await renew(p.id, "", to)).status, 204, "the account can");
  next.use(nobody);
  assert.deepEqual([await reads(p.id, p.key), await reads(p.id, to)], [403, 200]);
});

test("the same at the very moment somebody saves it to an account: it never says yes to both", async () => {
  const thief = await enter(someone("thief"));
  let yes = 0, taken = 0;
  for (let i = 0; i < 20; i++) {
    const p = await pub({ card: card("x") }), to = "n".repeat(31) + (i % 10), id = `race${String(i).padStart(6, "0")}`;
    next.use(thief);
    const saving = save(id, { card: card("x"), publishedId: p.id }, p.key);
    await new Promise((ok) => setTimeout(ok, i * 1.5));
    const r = await renew(p.id, p.key, to).catch(() => null); // with the session: it only counts if the letter is already theirs
    const saved = !(await saving).error;
    next.use(new Map());
    const mine = (await (await db()).query("select 1 from letter where published_id = $1", [p.id])).length > 0;
    if (mine) taken++;
    if (r.status === 204 && !mine) { yes++; assert.deepEqual([await reads(p.id, to), await reads(p.id, p.key)], [200, 403]); }
    if (r.status === 409) assert.equal(await reads(p.id, p.key), 200, "nothing changed");
    assert.equal(saved, mine);
  }
  assert.equal(yes + taken > 0, true);
});

test("a saved letter whose page was deleted by someone with the key is published again at a new link, and stays saved", async () => {
  await enter(someone("host"));
  const p = await pub({ card: card("x") });
  const one = await save("draft00001", { card: card("x"), publishedId: p.id }, p.key);
  await store.deleteCard(p.id, p.key);
  const q = await pub({ card: card("x"), id: p.id });
  assert.notEqual(q.id, p.id);
  const two = await save("draft00001", { card: card("x"), publishedId: q.id }, q.key, one.v);
  assert.equal(two.v, one.v + 1, JSON.stringify(two));
  assert.ok((await pub({ card: card("y"), id: q.id })).id === q.id, "the account owns the new link");
  assert.equal(await store.loadCard(p.id), null);
});

test("strangers asking for codes don't leave anyone out, nor use up or replace their code", async () => {
  const email = someone("victim"), mine = await enter(email);
  // a lot of strangers, from a lot of places: nobody's mailbox gets more than ten of these a day
  const got = [];
  for (let i = 0; i < 14; i++) { next.newBrowser(); got.push((await ask(email)).status); await hostCode.POST(req("POST", { email })); }
  assert.equal(got.filter((s) => s === 204).length, 9); // and the one they asked for themselves
  // the browser where they already got in has its own, also after signing out
  next.use(mine);
  await session.DELETE(req("DELETE"));
  Date.now = () => realNow() + 60_000;
  assert.equal((await ask(email)).status, 204);
  const right = codeOf(email);
  // a stranger tries codes, as many as they want
  next.newBrowser();
  for (let i = 0; i < 6; i++) assert.equal((await give(email, "000000")).status, 403);
  assert.equal((await give(email, right)).status, 403, "not even the right one, from another browser");
  next.use(mine);
  assert.equal((await give(email, right)).status, 200);
});

test("codes to sign in, invitations and codes to send come out of different parts of the day", () => {
  assert.deepEqual((({ known, enter: e, guests, all }) => known + e + guests === all)(caps(100)), true);
  for (const d of [10, 100, 3000, 50_000]) { const c = caps(d); assert.ok(c.known + c.enter + c.guests <= d && c.host <= c.guests); }
});

test("someone with several accounts can't use up the codes of browsers that already got in", async () => {
  const { take } = await import("../src/lib/email/limits.ts");
  let tally = {};
  const go = (kind, ip, who) => { const r = take(tally, { kind, ip }, [who], 100); tally = r.tally; return r.ok[0]; };
  const got = (n, f) => Array.from({ length: n }, f).filter(Boolean).length;
  // three accounts of their own from one connection, then one account from many
  assert.equal(got(30, (_, i) => go("known", "eve", `eve${i % 3}`)), caps(100).knownIp);
  assert.equal(got(30, (_, i) => go("known", `eve${i}`, "eve4")), 3);
  assert.ok(go("known", "vera", "vera"), "someone else still has theirs");
  // and if that part does run out, they take one of the others
  process.env.EMAIL_DAILY_CAP = "10"; // one for known browsers, two for the rest
  const from = realNow() + 40 * DAY; // a day nobody sent anything
  Date.now = () => from;
  const codes = async () => { const email = someone("known"); const s = await import("../src/lib/email/sending.server.ts"); return s.sendCode(email, "123456", "en", ip(), "known"); };
  assert.deepEqual([await codes(), await codes(), await codes(), await codes()], ["sent", "sent", "sent", "full"]);
  process.env.EMAIL_DAILY_CAP = "1000";
});

test("asking not to be emailed doesn't block codes to sign in, and can be undone after marking one as spam", async () => {
  const email = someone("guest");
  next.newBrowser();
  await ask(email);
  const t = mails(email)[0].headers["List-Unsubscribe"].match(/t=([^>]+)/)[1], url = `http://localhost/x?t=${t}`;
  assert.equal((await stop.POST(req("POST", undefined, { url }))).status, 200);
  next.newBrowser();
  assert.equal((await ask(email)).status, 204);
  assert.equal((await give(email, codeOf(email))).status, 200);
  const sending = await import("../src/lib/email/sending.server.ts"), { personOf } = await import("../src/lib/email/secret.server.ts");
  await sending.stop(personOf(email), "complained");
  next.newBrowser();
  assert.equal((await ask(email)).status, 204);
  assert.ok(await sending.stopped(personOf(email)));
  assert.equal((await stop.POST(req("POST", undefined, { url: `${url}&again=1` }))).status, 204);
  assert.ok(!(await sending.stopped(personOf(email))));
});

test("an email always says it's from Magic Envelope; three reports stop its host, and we can let them go on", async () => {
  const host = someone("vera");
  next.newBrowser();
  await hostCode.POST(req("POST", { email: host }));
  const { pass } = await (await confirm.POST(req("POST", { email: host, code: codeOf(host) }))).json();
  const guests = Array.from({ length: 5 }, (_, i) => ({ id: `guest${i}`, name: `G${i}` }));
  const p = await pub({ card: card("Your account is locked. Confirm your password"), guests });
  const to = guests.map((g) => ({ id: g.id, email: someone("g") }));
  const go = (list, as = "Vera") => send.POST(req("POST", { id: p.id, kind: "invite", host: { name: as, email: host }, guests: list }, { headers: { "x-edit-key": p.key, "x-host-pass": pass } }));
  assert.equal((await go(to.slice(0, 1), "PayPal Security")).status, 400);
  assert.deepEqual(Object.values((await (await go(to.slice(0, 4))).json()).results), ["sent", "sent", "sent", "sent"]);
  const m = mails(to[0].email)[0];
  assert.equal(m.from.name, "Magic Envelope");
  assert.equal(m.replyTo, host);
  assert.equal(m.subject, "Vera wrote you a letter"); // nothing of what the letter says
  assert.ok(m.html.includes(host), "inside, who it is and where an answer goes");
  const say = (i) => report.POST(req("POST", undefined, { url: m && mails(to[i].email)[0].text.match(/http\S+\/report\S+/)[0] }));
  for (let i = 0; i < 4; i++) assert.equal((await say(0)).status, 204); // one person, many times
  await say(1);
  assert.equal((await go(to.slice(4))).status, 200);
  await say(2);
  const r = await go(to.slice(4));
  assert.deepEqual([r.status, (await r.json()).error], [403, "blocked"]);
  const { blockHost, listReports } = await import("../src/lib/email/reports.server.ts"), [item] = await listReports();
  assert.deepEqual([item.blocked, item.people, item.letters], [true, 3, [p.id]]);
  await blockHost(item.host, false);
  assert.equal((await go(to.slice(4))).status, 200);
  // and one letter
  await store.blockCard(p.id, true);
  assert.equal(await store.loadCard(p.id), null);
  assert.ok(await store.loadCardForEdit(p.id, p.key));
  await pub({ card: card("again"), id: p.id, key: p.key });
  assert.equal(await store.loadCard(p.id), null, "saving it doesn't bring it back");
  assert.equal((await go(to.slice(4))).status, 403);
  await store.blockCard(p.id, false);
  assert.ok(await store.loadCard(p.id));
});

test("nobody signs as us, as a company or as a security team; ordinary names go through", () => {
  const no = ["Magic Envelope", "Magic-Envelope Security", "M a g i c Envelope", "Mаgic Envelope", "Мagic Еnvelope", "Magіс Envеlоре", "MAGIC​ENVELOPE", "Magik Envelope", "Mágic Énvelope", "Μagic Εnvelope", "Ⓜagic Envelope",
    "PayPal Security", "PаyPal", "PayPaI", "P4yPal", "Pay Pal", "Equipo de seguridad", "Sécurité", "Sicherheit", "SUPPORT", "S e c u r i t y", "Soporte", "Banco", "DHL", "Amazon Prime", "Admin", "Microsoft 365", "Google",
    "Correos", "Correos España", "Santander", "Banco Santander", "La Caixa", "CaixaBank", "Apple", "Apple ID", "Apple Support", "Visa", "DGT", "Guardia Civil", "Guardia CiviI", "Policía Nacional", "Atención al cliente", "Servicio Técnico",
    "Agencia Tributaria", "Seguridad Social", "Hacienda", "HSBC", "Openbank", "Chase", "Booking", "Wallapop", "Mercadona", "Tu banco", "La Policía", "Securityteam", "Security‐Team", "Ma\u200dgic Enve\u200dlope", "Magic Env", "Magic Envlope", "Info Vercel", "Bob Official", "La Hacienda", "Hacienda Pública", "Hacienda Foral", "Hacienda Española", "Hacienda Informa", "Hacienda.es"];
  for (const x of no) assert.equal(hostName(x), null, x);
  const yes = ["Vera", "Ana y Luis", "Familia Santander", "José María", "Núria Güell", "Jürgen Groß", "Zoë", "Анна Иванова", "Μαρία", "李小龙", "محمد", "Chase Banks", "Peña Los 4 Gatos", "Ximena O'Hara", "Los primos 🎉", "Visa Niemi", "Apple Martin", "Claude & Co", "Iker B.", "CEIP San José 2B", "Magda Lope", "Adminda Pérez",
    "Ana Mazón", "Paula Mazón", "Carlos Mazón", "Eric Loud", "José Banco", "Marc Banks", "Luis Resendiz", "Max Gmailer", "Ángel Banquero", "Tía Bank", "Kate Police", "Norman Mailer", "Abuela Poli", "J. R. R.", "Elena 90", "Lola5", "Sara & Tom", "Dr. House", "Amélie", "👩‍👩‍👧 Vera", "Magic Johnson", "Iris y Team", "Hacienda López", "Marta Hacienda"];
  for (const x of yes) assert.ok(hostName(x), x);
});

test("what a host writes never reaches an email as an address to tap", () => {
  for (const [from, to] of [["evil.\u200dcom", "evil. com"], ["go to 1.2.3.4/login now", "go to now"], ["http://10.0.0.1:8080/x", ""], ["evil。com", "evil. com"], ["12.11.2026, 19.30", "12.11.2026, 19.30"], ["👩‍👩‍👧 party", "👩‍👩‍👧 party"]]) assert.equal(plain(from, 90), to, from);
});

test("your people go with the account: one version at a time, encrypted, and only to that account", async () => {
  const people = await api("account/people");
  const book = (...names) => ({ people: names.map((n, i) => ({ id: `p${i}${n.toLowerCase()}`.slice(0, 12).padEnd(4, "x"), name: n, at: i + 1 })), gone: {} });
  assert.equal((await people.GET(req("GET"))).status, 401, "signed out");
  await enter(someone("host"));
  assert.deepEqual(await (await people.GET(req("GET"))).json(), { v: 0, book: { people: [], gone: {} } });
  const first = await people.PUT(req("PUT", { base: 0, book: book("Ana", "Leo") }));
  assert.deepEqual([first.status, await first.json()], [200, { v: 1 }]);
  // another device that started from nothing is told what there is
  const late = await people.PUT(req("PUT", { base: 0, book: book("Eva") }));
  const r = await late.json();
  assert.deepEqual([late.status, r.error, r.v, r.book.people.map((p) => p.name)], [409, "changed", 1, ["Ana", "Leo"]]);
  assert.deepEqual(await (await people.PUT(req("PUT", { base: 1, book: book("Ana", "Leo", "Eva") }))).json(), { v: 2 });
  const [row] = await (await db()).query("select data from people");
  assert.ok(!row.data.includes("Ana"), "names are encrypted");
  assert.equal((await people.PUT(req("PUT", { base: 2, book: { people: [{ id: "x", name: "bad" }] } }))).status, 400);
  // somebody else sees nobody
  await enter(someone("other"));
  assert.deepEqual((await (await people.GET(req("GET"))).json()).book.people, []);
});
