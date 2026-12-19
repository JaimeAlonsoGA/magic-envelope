import { createHmac, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { expect, test } from "./helpers";

test.beforeEach(({}, info) => test.skip(info.project.name !== "1280", "doesn't depend on the width"));
test.describe.configure({ mode: "serial" });

// these modules refuse to load outside the server; here, this is the server
const require = createRequire(__filename);
const guard = require.resolve("server-only");
require.cache[guard] = { id: guard, filename: guard, loaded: true, exports: {} } as never;
const { provider } = require("../src/lib/email/provider.server") as typeof import("../src/lib/email/provider.server");
const { newCode, confirm, confirmed } = require("../src/lib/verify.server") as typeof import("../src/lib/verify.server");

const hook = randomBytes(24);
const keep = { ...process.env }, realFetch = globalThis.fetch, realNow = Date.now;
test.afterEach(() => { for (const k of ["RESEND_API_KEY", "RESEND_WEBHOOK_SECRET", "EMAIL_SECRET", "EMAIL_OUTBOX", "VERCEL", "NODE_ENV"]) { if (keep[k] === undefined) delete process.env[k]; else (process.env as Record<string, string>)[k] = keep[k]!; } globalThis.fetch = realFetch; Date.now = realNow; });
const env = (e: Record<string, string>) => Object.assign(process.env, { RESEND_API_KEY: "", RESEND_WEBHOOK_SECRET: "", EMAIL_SECRET: "", EMAIL_OUTBOX: "", VERCEL: "", NODE_ENV: "production" }, e);
const ready = { RESEND_API_KEY: "re_test", RESEND_WEBHOOK_SECRET: `whsec_${hook.toString("base64")}`, EMAIL_SECRET: "x".repeat(32) };
const mail = { key: "k1", to: "leo@example.com", from: { name: "Magic Envelope", address: "invitations@magic-envelope.com" }, replyTo: "vera@example.com", subject: "s", html: "h", text: "t", tags: { letter: "abc" } };

test("email is off unless it's fully set up, and never an outbox in production", () => {
  env({}); expect(provider()).toBeNull();
  env({ ...ready, RESEND_WEBHOOK_SECRET: "" }); expect(provider()).toBeNull();
  env({ ...ready, EMAIL_SECRET: "short" }); expect(provider()).toBeNull();
  env({ VERCEL: "1", EMAIL_OUTBOX: "on" }); expect(provider()).toBeNull();
  env(ready); expect(provider()).not.toBeNull();
});

test("Resend: what is sent, and what each answer means", async () => {
  env(ready);
  const calls: { url: string; init: RequestInit }[] = [];
  const answers: [number, object, Record<string, string>?][] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, init }); const [status, body, headers] = answers.shift()!; return new Response(JSON.stringify(body), { status, headers }); }) as never;
  const go = (...a: typeof answers) => { answers.push(...a); return provider()!.send(mail); };
  expect(await go([200, { id: "1" }])).toBe("sent");
  expect(calls[0].url).toBe("https://api.resend.com/emails");
  expect(calls[0].init.headers).toMatchObject({ "idempotency-key": "k1" });
  expect(JSON.parse(calls[0].init.body as string)).toMatchObject({ from: "\"Magic Envelope\" <invitations@magic-envelope.com>", to: ["leo@example.com"], reply_to: "vera@example.com", tags: [{ name: "letter", value: "abc" }] });
  expect(await go([429, { name: "rate_limit_exceeded" }, { "retry-after": "0.01" }], [200, {}])).toBe("sent");
  expect(await go([429, { name: "daily_quota_exceeded" }])).toBe("full");
  expect(await go([409, { name: "invalid_idempotent_request" }])).toBe("sent");
  expect(await go([409, { name: "concurrent_idempotent_requests" }])).toBe("busy");
  expect(await go([422, { name: "validation_error" }])).toBe("bad");
  expect(await go([403, { name: "validation_error" }])).toBe("failed");
  globalThis.fetch = (async () => { throw new Error("down"); }) as never;
  expect(await provider()!.send(mail)).toBe("failed");
});

test("the webhook only listens to the provider", async () => {
  env(ready);
  const req = (body: object, { at = Math.floor(Date.now() / 1000), secret = hook, sig = "" } = {}) => {
    const text = JSON.stringify(body);
    return new Request("http://x/", { method: "POST", body: text, headers: { "svix-id": "m1", "svix-timestamp": String(at), "svix-signature": sig || `v1,bad= v1,${createHmac("sha256", secret).update(`m1.${at}.${text}`).digest("base64")}` } });
  };
  const bounce = { type: "email.bounced", data: { from: "Magic Envelope <invitations@magic-envelope.com>", to: ["leo@example.com"], tags: { letter: "abc", guest: "leo001" }, bounce: { type: "Permanent" } } };
  const p = provider()!;
  expect(await p.troubles(req(bounce))).toEqual([{ to: ["leo@example.com"], why: "bounced", tags: { letter: "abc", guest: "leo001" } }]);
  expect(await p.troubles(req({ ...bounce, type: "email.complained" }))).toMatchObject([{ why: "complained" }]);
  expect(await p.troubles(req({ ...bounce, data: { ...bounce.data, bounce: { type: "Temporary" } } }))).toEqual([]);
  for (const type of ["email.suppressed", "email.complained", "email.bounced"]) for (const from of ["Other <hello@other.example.com>", "hello@magic-envelope.com.other.example.com", "\"a@magic-envelope.com\" <x@other.example.com>", undefined]) {
    expect(await p.troubles(req({ ...bounce, type, data: { ...bounce.data, from } })), `${type} ${from}`).toEqual([]);
  }
  expect(await p.troubles(req({ ...bounce, data: { ...bounce.data, from: "invitations@Magic-Envelope.com" } }))).toHaveLength(1);
  expect(await p.troubles(req({ type: "email.delivered", data: { to: ["leo@example.com"] } }))).toEqual([]);
  expect(await p.troubles(req(bounce, { secret: randomBytes(24) }))).toBeNull();
  expect(await p.troubles(req(bounce, { sig: "v1,AAAA" }))).toBeNull();
  expect(await p.troubles(req(bounce, { at: Math.floor(Date.now() / 1000) - 3600 }))).toBeNull();
});

test("codes: short life, few tries, one use, and only for what they were asked", async () => {
  const who = `host-${randomBytes(5).toString("hex")}@example.com`;
  const me = { browser: "b1", ip: "1" };
  const other = "sign-in" as never; // a purpose that doesn't exist yet
  const first = await newCode("send", who, me);
  if (!("code" in first)) throw new Error("no code");
  expect(await newCode("send", who, me)).toEqual({ error: "soon" });
  expect(await confirm(other, who, first.code, "b1")).toEqual({ error: "expired" });
  const wrong = first.code === "000000" ? "000001" : "000000";
  expect(await confirm("send", who, wrong, "b1")).toEqual({ error: "wrong" });
  expect(await confirm("send", who, first.code, "b2")).toEqual({ error: "expired" }); // another browser
  expect(await confirm("send", who, first.code, undefined)).toEqual({ error: "expired" });
  const ok = await confirm("send", who, first.code, "b1");
  if (!("pass" in ok)) throw new Error("no pass");
  expect(await confirm("send", who, first.code, "b1")).toEqual({ error: "expired" }); // once
  expect(await confirmed("send", who, ok.pass)).toBe(true);
  expect(await confirmed(other, who, ok.pass)).toBe(false);
  expect(await confirmed("send", "someone@example.com", ok.pass)).toBe(false);
  expect(await confirmed("send", who, "../../cards/x")).toBe(false);

  let t = realNow();
  Date.now = () => t;
  t += 60_000;
  const second = await newCode("send", who, me);
  if (!("code" in second)) throw new Error("no code");
  t += 11 * 60_000;
  expect(await confirm("send", who, second.code, "b1")).toEqual({ error: "expired" });
  const third = await newCode("send", who, me);
  if (!("code" in third)) throw new Error("no code");
  const bad = third.code === "000000" ? "000001" : "000000";
  const tries = [];
  for (let i = 0; i < 5; i++) tries.push(await confirm("send", who, bad, "b1"));
  expect(tries.map((x) => ("error" in x ? x.error : ""))).toEqual(["wrong", "wrong", "wrong", "wrong", "tries"]);
  expect(await confirm("send", who, third.code, "b1")).toEqual({ error: "tries" });
  t += 60_000;
  expect(await newCode("send", who, me)).toHaveProperty("code");
  t += 60_000;
  expect(await newCode("send", who, me)).toEqual({ error: "limit" }); // four in an hour
});
