// The Resend account also sends for another site, so its daily quota and its webhook are shared. An imitation of
// Resend; nothing is sent. On both stores, like account.test.mjs.
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";

const dir = mkdtempSync(join(tmpdir(), "me-")), hook = randomBytes(24);
process.chdir(dir);
after(() => { process.chdir(tmpdir()); rmSync(dir, { recursive: true, force: true }); });
Object.assign(process.env, { RESEND_API_KEY: "re_test", RESEND_WEBHOOK_SECRET: `whsec_${hook.toString("base64")}`, EMAIL_SECRET: "x".repeat(40), EMAIL_DAILY_CAP: "100", DATABASE_URL: "", NEXT_PUBLIC_SITE_URL: "http://localhost:4799" });
const next = await import("./next.mjs");
const api = (p) => import(`../src/app/api/${p}/route.ts`);
const [publish, hostCode, confirm, send, status, events] = await Promise.all(["publish", "email/code", "email/confirm", "email/send", "email", "email/events"].map(api));
const sending = await import("../src/lib/email/sending.server.ts"), { personOf } = await import("../src/lib/email/secret.server.ts");

const realNow = Date.now, realFetch = globalThis.fetch, asked = [];
let refuse = null;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://api.resend.com/")) return realFetch(url, init);
  asked.push(JSON.parse(init.body));
  return refuse ? Response.json({ name: refuse }, { status: 429 }) : Response.json({ id: "1" });
};
after(() => { globalThis.fetch = realFetch; });
beforeEach(() => { Date.now = realNow; refuse = null; asked.length = 0; console.error = () => {}; next.newBrowser(); });

let n = 0;
const req = (method, body, headers = {}) => new Request("http://localhost/x", { method, headers: { host: "localhost", origin: "http://localhost", "x-forwarded-for": `10.7.${n >> 8}.${++n & 255}`, "content-type": "application/json", ...headers }, body: body && JSON.stringify(body) });
const out = async (r) => ({ status: r.status, ...(r.status === 204 ? {} : await r.json()) });
const someone = (w) => `${w}${++n}@example.com`;
const code = async (email) => out(await hostCode.POST(req("POST", { email })));
/** A host with a confirmed address and a letter for six people. */
async function host() {
  const email = someone("vera");
  assert.equal((await code(email)).status, 204);
  const { pass } = await out(await confirm.POST(req("POST", { email, code: asked.at(-1).subject.match(/\d{6}/)[0] })));
  const guests = Array.from({ length: 6 }, (_, i) => ({ id: `guest${i}`, name: `G${i}` }));
  const p = await out(await publish.POST(req("POST", { guests, card: { v: 1, lang: "en", kind: "party", style: "confetti", seal: "icon:cake", sealShape: "scallop", blocks: [{ id: "h1", type: "heading", text: "x", size: "xl", italic: false }] } })));
  const to = guests.map((g) => ({ id: g.id, email: someone("g") }));
  return { to, send: async () => out(await send.POST(req("POST", { id: p.id, kind: "invite", host: { name: "Vera", email }, guests: to }, { "x-edit-key": p.key, "x-host-pass": pass }))), left: async () => { const u = new Request(`http://localhost/x?id=${p.id}`, { headers: { "x-edit-key": p.key, "x-host-email": email } }); return (await out(await status.GET(u))).left; } };
}
const day = (d) => { const t = realNow() + d * 24 * 3600_000; Date.now = () => t; };

test("Resend refuses because the other site used the day up: like our own cap, without asking again until tomorrow", async () => {
  for (const [i, name] of ["daily_quota_exceeded", "monthly_quota_exceeded"].entries()) {
    day(10 + i * 10);
    const h = await host();
    assert.ok((await h.left()) > 0);
    refuse = name;
    asked.length = 0;
    const r = await h.send();
    assert.equal(r.status, 200, "not an error");
    assert.deepEqual([...new Set(Object.values(r.results))], ["later"]);
    assert.equal(r.left, 0);
    assert.ok(asked.length <= 3, `the three that were on their way at most: ${asked.length}`);
    // and from here on nobody asks Resend, for anything
    asked.length = 0;
    refuse = null;
    assert.deepEqual([...new Set(Object.values((await h.send()).results))], ["later"]);
    assert.equal(await h.left(), 0);
    const email = someone("leo");
    assert.deepEqual(await code(email), { status: 429, error: "full" });
    assert.deepEqual(await code(email), { status: 429, error: "full" }, "and it never says we've just sent one");
    for (const kind of ["enter", "known", "send"]) assert.equal(await sending.sendCode(email, "123456", "en", "1", kind), "full");
    assert.equal(asked.length, 0);
    // tomorrow it starts again, and whoever was left out gets theirs
    day(11 + i * 10);
    assert.deepEqual([...new Set(Object.values((await h.send()).results))], ["sent"]);
    assert.equal(asked.length, 6);
  }
});

test("a code refused by Resend closes the day too", async () => {
  day(40);
  refuse = "daily_quota_exceeded";
  assert.deepEqual(await code(someone("leo")), { status: 429, error: "full" });
  refuse = null;
  asked.length = 0;
  assert.deepEqual(await code(someone("leo")), { status: 429, error: "full" });
  assert.equal(asked.length, 0);
});

test("what happens to the other site's emails blocks nobody here, nor counts", async () => {
  const tell = async (type, from, to, tags = {}) => {
    const text = JSON.stringify({ type, data: { from, to: [to], tags, bounce: { type: "Permanent" } } }), at = Math.floor(Date.now() / 1000);
    return (await events.POST(new Request("http://localhost/x", { method: "POST", body: text, headers: { "svix-id": "m", "svix-timestamp": String(at), "svix-signature": `v1,${createHmac("sha256", hook).update(`m.${at}.${text}`).digest("base64")}` } }))).status;
  };
  const { listReports } = await import("../src/lib/email/reports.server.ts");
  const leo = someone("leo"), tags = { letter: "abcdef", guest: "leo001", host: "h".repeat(43) };
  for (const type of ["email.complained", "email.bounced", "email.suppressed"]) assert.equal(await tell(type, "Other <hello@other.example.com>", leo, tags), 200);
  assert.equal(await sending.stopped(personOf(leo)), false);
  assert.deepEqual(await listReports(), []);
  assert.equal((await code(leo)).status, 204, "and they can still be written to");
  // ours do
  assert.equal(await tell("email.complained", "Magic Envelope <invitations@magic-envelope.com>", leo), 200);
  assert.equal(await sending.stopped(personOf(leo)), true);
});
