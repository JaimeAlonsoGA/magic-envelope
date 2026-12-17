// "Continue with Google", against an imitation of it: who gets into which account, and everything somebody could
// send us in its place. On both stores, like account.test.mjs.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { CLIENT, SECRET, imitateGoogle } from "./google.mjs";

const here = process.cwd(), dir = mkdtempSync(join(tmpdir(), "me-"));
symlinkSync(join(here, "migrations"), join(dir, "migrations"));
process.chdir(dir);
const SITE = "http://localhost:4799", BACK = `${SITE}/api/account/google/back`;
const g = await imitateGoogle({ back: BACK });
after(async () => { await g.close(); process.chdir(tmpdir()); rmSync(dir, { recursive: true, force: true }); setTimeout(() => process.exit(), 200).unref(); });
Object.assign(process.env, { DATABASE_URL: "local", EMAIL_OUTBOX: "on", EMAIL_DAILY_CAP: "1000", EMAIL_SECRET: "", ACCOUNT_SECRET: "", RESEND_API_KEY: "", NEXT_PUBLIC_SITE_URL: SITE, GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: SECRET, GOOGLE_TEST_URL: g.url });

const next = await import("./next.mjs");
const api = (p) => import(`../src/app/api/${p}/route.ts`);
const [google, backRoute, finishRoute, on, code, session, account] = await Promise.all(["account/google", "account/google/back", "account/google/finish", "account/on", "account/code", "account/session", "account"].map(api));
const { db } = await import("../src/lib/account/db.server.ts");
const id = await import("../src/lib/account/google-id.server.ts");
const { pageOf } = await import("../src/lib/account/google.server.ts");
const { insideApp } = await import("../src/lib/account/google.ts");
const { caps } = await import("../src/lib/email/limits.ts");
const q = async (sql, p) => (await db()).query(sql, p);

const realNow = Date.now, realLog = console.error;
let logged = [];
beforeEach(() => { Date.now = realNow; logged = []; console.error = (...a) => logged.push(a.join(" ")); g.claims = {}; g.header = {}; g.forge = null; g.status = 200; next.newBrowser(); });
after(() => { console.error = realLog; });

let n = 0;
const ip = () => `10.${(++n >> 8) & 255}.${n & 255}.8`;
const req = (method, body, { headers = {}, from = ip(), url = `${SITE}/x` } = {}) => new Request(url, {
  method, headers: { host: "localhost:4799", origin: SITE, "x-forwarded-for": from, "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
});
const out = async (r) => ({ status: r.status, ...(r.status === 204 ? {} : await r.json()) });
const begin = async (more = {}, o) => out(await google.POST(req("POST", { back: "/es", lang: "es", ...more }, o)));
/** Google's page sends the browser to `url`. */
const arrive = async (url) => { const r = await backRoute.GET(new Request(url, { headers: { host: "localhost:4799", "x-forwarded-for": ip(), "sec-fetch-site": "cross-site" } })); return { status: r.status, to: r.headers.get("location") }; };
const finish = async (state) => out(await finishRoute.POST(req("POST", { state })));
/** All of it, as one person. */
const via = async (who, more) => { const b = await begin(more); assert.equal(b.status, 200, JSON.stringify(b)); await arrive(g.choose(b.url, who)); return { ...(await finish(b.state)), state: b.state }; };
const whoami = async () => { const r = await out(await account.GET(req("GET"))); return r.tag ?? null; };
const someone = (w, at = "example.com") => `${w}${++n}@${at}`;
const mails = (to) => readdirSync(join(dir, ".data/outbox")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, ".data/outbox", f)))).filter((m) => m.to === to).sort((a, b) => b.at - a.at);
const askCode = (email) => code.POST(req("POST", { email }));
const codeOf = (to) => mails(to)[0].subject.match(/\d{6}/)[0];
/** In with an emailed code, as always. */
const byCode = async (email, more = {}) => { assert.equal((await askCode(email)).status, 204); const r = await out(await session.POST(req("POST", { email, code: codeOf(email), ...more }))); assert.equal(r.status, 200); return whoami(); };
const leave = () => next.newBrowser();

/* ───────────── Who gets into which account ───────────── */

test("somebody new with Gmail: an account, and the same one next time, from anywhere", async () => {
  const email = someone("ana", "gmail.com");
  const r = await via({ email });
  assert.deepEqual([r.status, r.fresh], [200, true]);
  const tag = await whoami();
  assert.ok(tag);
  leave();
  assert.equal((await via({ email })).fresh, false);
  assert.equal(await whoami(), tag);
  leave();
  assert.equal(await byCode(email), tag, "with a code it's the same account");
});

test("an account made with a code opens with Google when Google runs the mailbox", async () => {
  for (const who of [{ email: someone("bea", "gmail.com") }, { email: someone("bea", "club.example.org"), hd: "club.example.org" }]) {
    leave();
    const tag = await byCode(who.email);
    leave();
    assert.equal((await via(who)).fresh, false);
    assert.equal(await whoami(), tag);
  }
  // the same mailbox written otherwise
  leave();
  const tag = await byCode("du.sty@gmail.com");
  leave();
  await via({ email: "dusty@gmail.com" });
  assert.equal(await whoami(), tag);
});

test("a Google account with somebody's address at another provider doesn't open their account", async () => {
  const email = someone("carla"), tag = await byCode(email);
  leave();
  const r = await via({ email });
  assert.deepEqual([r.status, r.error, r.email], [409, "code", email]);
  assert.equal(await whoami(), null);
  // an organization that isn't the one of that address doesn't vouch for it
  assert.equal((await via({ email, hd: "evil.example.org" })).error, "code");
  assert.equal((await via({ email, hd: "xexample.com", sub: "9" })).error, "code");
  assert.equal(await whoami(), null);
  // with the code they show it's theirs, and from then on Google is enough
  Date.now = () => realNow() + 60_000;
  const again = await via({ email });
  assert.equal(await byCode(email, { google: again.state }), tag);
  leave();
  assert.equal((await via({ email })).fresh, false);
  assert.equal(await whoami(), tag);
});

test("\"you have a letter\" goes only to an address the account holds", async () => {
  const { ownerOf } = await import("../src/lib/account/letters.server.ts");
  for (const [email, holds] of [[someone("noa"), false], [someone("noa", "gmail.com"), true]]) {
    leave();
    const before = (await q("select account_id from google")).map((x) => x.account_id);
    await via({ email });
    const { account_id } = (await q("select account_id from google")).find((x) => !before.includes(x.account_id)), published = `letter${++n}`;
    await q("insert into letter (account_id, id, published_id, doc, people) values ($1, $2, $2, '', '')", [account_id, published]);
    assert.equal(await ownerOf(published), holds ? email : null);
  }
});

test("whoever once had an address can't lie in wait for whoever has it now", async () => {
  const email = someone("dora");
  // the one from before makes an account with Google, which checked that address years ago
  assert.equal((await via({ email, sub: "former" })).fresh, true);
  const former = await whoami();
  leave();
  // the one who has it today gets their own, empty, and the other never gets into it
  const now = await byCode(email);
  assert.notEqual(now, former);
  leave();
  await via({ email, sub: "former" });
  assert.equal(await whoami(), former);
  assert.deepEqual(await q("select email_hash from account where id = $1", [former]), [{ email_hash: null }]);
});

test("a Google account that changes its address keeps its account, and opens nobody else's", async () => {
  const mine = someone("eva", "gmail.com"), theirs = someone("fer", "gmail.com");
  await via({ email: mine, sub: "eva-1" });
  const tag = await whoami();
  leave();
  const other = await byCode(theirs);
  leave();
  assert.equal((await via({ email: theirs, sub: "eva-1" })).fresh, false);
  assert.equal(await whoami(), tag);
  assert.notEqual(tag, other);
});

test("an organization gives an address to somebody new: they don't inherit the account", async () => {
  const email = someone("info", "club.example.org"), hd = "club.example.org";
  await via({ email, hd, sub: "first" });
  const tag = await whoami();
  leave();
  const r = await via({ email, hd, sub: "second" });
  assert.deepEqual([r.status, r.error], [409, "code"]);
  // they do have the mailbox, so a code lets them in, as it would without Google; and theirs is the Google that opens it now
  assert.equal(await byCode(email, { google: r.state }), tag);
  leave();
  assert.equal((await via({ email, hd, sub: "second" })).fresh, false);
  leave();
  assert.equal((await via({ email, hd, sub: "first" })).error, "code");
});

test("the wait for a code links only the account that holds that address, once, in that browser", async () => {
  const email = someone("gil"), tag = await byCode(email), stranger = someone("eve");
  leave();
  const r = await via({ email, sub: "gil" });
  // another account, from the same browser: nothing is linked, and the chance is gone
  await byCode(stranger, { google: r.state });
  leave();
  assert.equal((await via({ email, sub: "gil" })).error, "code");
  // another browser with the same trip
  const r2 = await via({ email, sub: "gil" });
  leave();
  Date.now = () => realNow() + 60_000;
  assert.equal(await byCode(email, { google: r2.state }), tag);
  leave();
  assert.equal((await via({ email, sub: "gil" })).error, "code");
});

test("the same person from two places at once makes one account", async () => {
  const who = { email: someone("hugo", "gmail.com"), sub: "hugo" };
  const a = await begin(), b = await begin();
  await arrive(g.choose(a.url, who));
  await arrive(g.choose(b.url, who));
  const r = await Promise.all([finish(a.state), finish(b.state)]);
  assert.deepEqual(r.map((x) => x.status), [200, 200]);
  assert.equal((await q("select count(*)::int as n from google where account_id = $1", [await whoami()]))[0].n, 1);
  assert.equal(r.filter((x) => x.fresh).length, 1);
});

/* ───────────── What isn't Google, or isn't for us ───────────── */

test("a signed answer that isn't exactly right is refused", async () => {
  const who = () => ({ email: someone("ivy", "gmail.com") }), now = Math.floor(realNow() / 1000);
  const refused = async (what, why) => { leave(); const r = await via(who()); assert.deepEqual([r.status, r.error], [403, "google"], what); assert.equal(await whoami(), null, what); assert.ok(logged.some((l) => l.includes(why)), `${what}: ${logged}`); logged = []; };
  for (const [what, claims, why] of [
    ["another issuer", { iss: "https://evil.example.com" }, "issuer"], ["issuer that begins the same", { iss: "https://accounts.google.com.evil.example" }, "issuer"],
    ["for another app", { aud: "other.apps.googleusercontent.com" }, "audience"], ["for several apps", { aud: [CLIENT, "other"] }, "audience"], ["asked by another app", { azp: "other" }, "audience"],
    ["expired", { exp: now - 120 }, "time"], ["no expiry", { exp: undefined }, "time"], ["expiry as text", { exp: "9999999999" }, "time"], ["from the future", { iat: now + 3600 }, "time"],
    ["another nonce", { nonce: "x".repeat(43) }, "nonce"], ["no nonce", { nonce: undefined }, "nonce"],
    ["address not verified", { email_verified: false }, "email"], ["says nothing of it", { email_verified: undefined }, "email"], ["no address", { email: undefined }, "email"],
    ["no id", { sub: "" }, "subject"], ["id that isn't text", { sub: { $ne: 1 } }, "subject"],
  ]) { g.claims = claims; await refused(what, why); }
  g.claims = {};

  const tell = (h, c, sig) => `${Buffer.from(JSON.stringify(h)).toString("base64url")}.${Buffer.from(JSON.stringify(c)).toString("base64url")}.${sig ?? ""}`;
  g.forge = (c) => tell({ alg: "none", kid: "one" }, c);
  await refused("no signature", "header");
  g.forge = (c) => { const t = tell({ alg: "HS256", kid: "one" }, c).slice(0, -1); return `${t}.${createHmac("sha256", g.publicPem()).update(t).digest("base64url")}`; };
  await refused("signed with the public key as if it were a secret", "header");
  g.forge = (c) => { const t = g.sign({ alg: "RS256", kid: "one" }, c).split("."); return `${t[0]}.${Buffer.from(JSON.stringify({ ...c, email: "victim@gmail.com" })).toString("base64url")}.${t[2]}`; };
  await refused("words changed after signing", "signature");
  g.other(); // not published yet when we last looked
  g.forge = (c) => g.sign({ alg: "RS256", kid: "one" }, c, "two");
  await refused("signed by somebody else", "signature");
  g.forge = (c) => `${g.sign({ alg: "RS256", kid: "one", crit: ["exp"] }, c)}`;
  await refused("asks for something we don't know", "header");
  g.forge = () => "a.b";
  await refused("not even a token", "shape");
  g.forge = null;
});

test("Google changes its keys: the new one is found, and a made-up name doesn't make us ask all the time", async () => {
  id.forgetKeys();
  g.drop("two");
  await via({ email: someone("jan", "gmail.com") });
  g.other();
  Date.now = () => realNow() + 61_000;
  g.forge = (c) => g.sign({ alg: "RS256", kid: "two" }, c, "two");
  leave();
  assert.equal((await via({ email: someone("jan", "gmail.com") })).status, 200);
  const before = g.keys;
  g.forge = (c) => g.sign({ alg: "RS256", kid: "nobody" }, c);
  for (let i = 0; i < 3; i++) { leave(); assert.equal((await via({ email: someone("jan", "gmail.com") })).status, 403); }
  assert.equal(g.keys, before);
});

test("the trip belongs to one browser and works once", async () => {
  const who = { email: someone("kai", "gmail.com") };
  // an attacker's own answer, opened in somebody else's browser: they don't end up inside the attacker's account
  const b = await begin(), link = g.choose(b.url, who), theirs = next.browser.jar;
  leave();
  assert.deepEqual(await arrive(link), { status: 303, to: `/es#google=${b.state}` });
  assert.equal((await finish(b.state)).error, "google");
  assert.equal(await whoami(), null);
  // not even if the victim has been to Google too
  await begin();
  await arrive(link);
  assert.equal((await finish(b.state)).error, "google");

  next.use(theirs);
  const c = await begin(), first = g.choose(c.url, who);
  await arrive(first);
  await arrive(`${BACK}?state=${c.state}&code=another`); // the first one counts
  assert.equal((await finish(c.state)).status, 200);
  await arrive(first);
  assert.equal((await finish(c.state)).error, "google", "once");
  // a state nobody asked for, or of something else
  assert.equal((await finish("x".repeat(43))).error, "google");
  assert.equal((await finish("short")).status, 400);
  assert.deepEqual(await arrive(`${BACK}?state=${"x".repeat(43)}&code=1`), { status: 303, to: `/#google=${"x".repeat(43)}` });
  // before Google has answered, and after ten minutes
  const d = await begin();
  assert.equal((await finish(d.state)).error, "google");
  const e = await begin();
  await arrive(g.choose(e.url, who));
  await q("update challenge set expires_at = now() - interval '1 second'");
  assert.equal((await finish(e.state)).error, "google");
});

test("Google only gives its answer to whoever asked, with their secret", async () => {
  const b = await begin(), tokens = g.tokens;
  const r = await fetch(`${g.url}/token`, { method: "POST", body: new URLSearchParams({ grant_type: "authorization_code", code: new URL(g.choose(b.url, { email: "x@gmail.com" })).searchParams.get("code"), client_id: CLIENT, client_secret: SECRET, redirect_uri: BACK, code_verifier: "guess" }) });
  assert.equal(r.status, 400, "the code alone, without PKCE's other half");
  assert.equal(g.tokens, tokens + 1);
  const asked = new URL(b.url).searchParams;
  assert.equal(asked.get("scope"), "openid email");
  assert.equal(asked.get("redirect_uri"), BACK);
  assert.equal(asked.get("code_challenge_method"), "S256");
  assert.equal(b.url.includes(SECRET), false);
  // the settings are wrong: nobody gets in, and the log says what to look at, without secrets
  process.env.GOOGLE_CLIENT_SECRET = "wrong";
  const bad = await via({ email: someone("leo", "gmail.com") });
  process.env.GOOGLE_CLIENT_SECRET = SECRET;
  assert.equal(bad.error, "google");
  assert.ok(logged.some((l) => l.includes("invalid_client")) && !logged.join().includes("wrong"));
});

test("they always come back to a page of ours", async () => {
  for (const p of ["//evil.example.com", "https://evil.example.com", "/\\evil.example.com", "/es/../../x", "/edit/abc#x", "/edit/abc?x=1", "javascript:alert(1)", "/edit/a/b", "/api/account", "", "/es\n/x", "/edit/%2e%2e", "/c/abcdef"]) {
    assert.equal(pageOf(p), "/", p);
    const b = await begin({ back: p });
    assert.ok((await arrive(g.choose(b.url, { email: "a@gmail.com" }))).to.startsWith("/#google="), p);
  }
  for (const p of ["/", "/es", "/de", "/edit/draft00001", "/edit/V1StGXR8_Z/invite"]) assert.equal(pageOf(p), p);
  // whatever the request says, Google is told the one address
  const b = await begin({}, { headers: { "x-forwarded-host": "localhost:4799", "x-forwarded-proto": "https" } });
  assert.equal(new URL(b.url).searchParams.get("redirect_uri"), BACK);
  assert.equal((await arrive(`${BACK}?error=access_denied&state=evil`)).to, "/");
});

test("they change their mind, or Google has a problem: back where they were, and nothing is left waiting", async () => {
  const b = await begin({ back: "/edit/draft00001/invite" });
  assert.deepEqual(await arrive(g.refuse(b.url)), { status: 303, to: `/edit/draft00001/invite#google=${b.state}.no` });
  assert.equal((await finish(b.state)).error, "google");
  const c = await begin();
  assert.equal((await arrive(`${BACK}?error=server_error&state=${c.state}`)).to, `/es#google=${c.state}`);
  // an answer that says it comes from somebody else
  const d = await begin();
  await arrive(g.choose(d.url, { email: "a@gmail.com" }).replace("accounts.google.com", "evil.example.com"));
  assert.equal((await finish(d.state)).error, "google");
});

test("only our own pages can begin or finish", async () => {
  const evil = { headers: { origin: "https://evil.example.com" } };
  assert.equal((await begin({}, evil)).error, "origin");
  assert.equal((await out(await finishRoute.POST(req("POST", { state: "x".repeat(43) }, evil)))).error, "origin");
  assert.equal((await out(await google.POST(req("POST", { back: "/" }, { headers: { host: "preview.example.com", origin: "https://preview.example.com" } })))).error, "off", "another address of ours isn't in Google's console");
});

/* ───────────── Showing it's them, and leaving ───────────── */

test("to delete everything they show it's them, with the Google account of that account and no other", async () => {
  const email = someone("mia", "gmail.com");
  await via({ email, sub: "mia" });
  const tag = await whoami(), old = async () => q("update session set proved_at = now() - interval '1 hour' where account_id = $1", [tag]);
  const erase = async () => (await account.DELETE(req("DELETE", {}))).status;
  await old();
  assert.equal(await erase(), 403);
  const r = await via({ email: someone("eve", "gmail.com") }, { again: true });
  assert.deepEqual([r.status, r.error], [403, "other"]);
  assert.equal(await whoami(), tag, "and they're still in their own");
  assert.equal(await erase(), 403);
  // one that began while in another account proves nothing here
  const b = await begin({ again: true }), mine = next.browser.jar;
  await arrive(g.choose(b.url, { email, sub: "mia" }));
  await byCode(someone("zoe"));
  assert.equal((await finish(b.state)).error, "google");
  next.use(mine);
  await via({ email, sub: "mia" });
  await old();

  const good = await via({ email, sub: "mia" }, { again: true });
  assert.equal(good.status, 200);
  const asked = await begin({ again: true });
  assert.equal(new URL(asked.url).searchParams.get("prompt"), "select_account");
  assert.equal(await erase(), 204);
  assert.deepEqual(await q("select * from google where account_id = $1", [tag]), []);
  assert.deepEqual(await q("select * from challenge where account_id = $1", [tag]), []);
  // afterwards they're somebody new
  assert.equal((await via({ email, sub: "mia" })).fresh, true);
  assert.notEqual(await whoami(), tag);
});

test("an account on its way out is finished off before making another", async () => {
  const who = { email: someone("nil", "gmail.com"), sub: "nil" };
  await via(who);
  const tag = await whoami();
  await q("update account set deleting_at = now() where id = $1", [tag]);
  leave();
  assert.equal((await via(who)).fresh, true);
  assert.deepEqual(await q("select id from account where id = $1", [tag]), []);
});

test("what is kept of Google: one hash. No token, no id, no address to read", async () => {
  const email = someone("olga", "gmail.com"), sub = "109876543210987654321";
  const b = await begin();
  const link = g.choose(b.url, { email, sub }), given = new URL(link).searchParams.get("code");
  await arrive(link);
  const waiting = JSON.stringify(await q("select * from challenge"));
  await finish(b.state);
  leave();
  const r = await via({ email: someone("pau"), sub: "555555555555" });
  assert.equal(r.status, 200);
  const all = waiting + JSON.stringify([await q("select * from challenge"), await q("select * from google"), await q("select * from account"), await q("select * from session")]);
  for (const x of [sub, "555555555555", given, "never-kept", "eyJ", email, b.state]) assert.equal(all.includes(x), false, x);
});

/* ───────────── With one way and without the other ───────────── */

test("without email there are still accounts, with Google; without Google, with codes; without both, none", async () => {
  const ways = async (host = "localhost:4799") => { const r = await (await on.GET(new Request(`${SITE}/x`, { headers: { host } }))).json(); return r; };
  assert.deepEqual(await ways(), { on: true, google: true, code: true });
  assert.deepEqual(await ways("preview.example.com"), { on: true, google: false, code: true });
  Object.assign(process.env, { EMAIL_OUTBOX: "off", NODE_ENV: "production" });
  assert.deepEqual(await ways(), { on: true, google: true, code: false });
  assert.equal((await via({ email: someone("quim") })).fresh, true, "with any address, as none can be claimed by somebody else");
  assert.ok(await whoami());
  process.env.GOOGLE_CLIENT_SECRET = "";
  assert.deepEqual(await ways(), { on: false, google: false, code: false });
  assert.equal((await begin()).error, "off");
  Object.assign(process.env, { EMAIL_OUTBOX: "on", NODE_ENV: "test" });
  assert.deepEqual(await ways(), { on: true, google: false, code: true });
  assert.equal((await begin()).error, "off");
  process.env.GOOGLE_CLIENT_SECRET = SECRET;
});

test("the imitation can't be used on Vercel, nor be anywhere but this computer", async () => {
  for (const [vercel, url] of [["1", g.url], ["", "https://evil.example.com"], ["", "http://localhost:1@evil.example.com"], ["", "http://localhost.evil.example.com:80"]]) {
    Object.assign(process.env, { VERCEL: vercel, GOOGLE_TEST_URL: url });
    assert.ok(id.askUrl({ state: "s", nonce: "n", verifier: "v", lang: "en", choose: false }).startsWith("https://accounts.google.com/o/oauth2/v2/auth?"), url);
  }
  delete process.env.VERCEL;
  process.env.GOOGLE_TEST_URL = g.url;
});

test("where Google lets nobody in, it isn't offered", () => {
  const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)", droid = "Mozilla/5.0 (Linux; Android 15; Pixel 9";
  for (const ua of [
    `${ios} Mobile/15E148 Instagram 350.0.0.30.90 (iPhone16,2; iOS 18_7; es_ES)`, `${ios} Mobile/15E148 WhatsApp/25.20.79`, `${ios} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]`, `${ios} Mobile/15E148`, `${ios} Version/18.0 Mobile/15E148 Safari/604.1 Telegram`,
    `${droid}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36 Instagram 350.0`, `${droid}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36`,
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)",
  ]) assert.equal(insideApp(ua), true, ua);
  for (const ua of [
    `${ios} Version/18.0 Mobile/15E148 Safari/604.1`, `${ios} CriOS/140.0 Mobile/15E148 Safari/604.1`, `${droid}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36`,
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0",
  ]) assert.equal(insideApp(ua), false, ua);
});

test("with Google, more of the day goes to invitations, and codes keep a part nobody can take", () => {
  const without = caps(100), w = caps(100, true);
  assert.deepEqual([w.guests, w.enter, w.known, w.codes], [85, 10, 5, 15]);
  assert.ok(w.guests > without.guests);
  for (const d of [1, 10, 100, 3000]) { const c = caps(d, true); assert.ok(c.enter >= 1 && c.known >= 1 && c.guests >= 1 && c.host <= c.guests); }
});
