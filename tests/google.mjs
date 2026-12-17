// An imitation of Google for the tests: it asks who you are, believes you, and checks everything Google checks about
// us (the settings, the return address, PKCE, each code once). Never the real one. google-server.mjs runs it
// for the browser tests.
import { createHash, createSign, generateKeyPairSync, randomBytes } from "node:crypto";
import { createServer } from "node:http";

export const CLIENT = "test-client.apps.googleusercontent.com", SECRET = "test-secret";
const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** `back`: the only return address it takes, as in Google's console. */
export async function imitateGoogle({ port = 0, back, host = "127.0.0.1" }) {
  const pair = () => generateKeyPairSync("rsa", { modulusLength: 2048 });
  const keys = { one: pair() }, codes = new Map();
  /** Tests change these to send something Google never would. */
  const g = { tokens: 0, keys: 0, asked: [], claims: {}, header: {}, sign: null, status: 200, wait: 0 };

  g.sign = (head, claims, kid = "one") => {
    const said = `${b64(head)}.${b64(claims)}`;
    return `${said}.${createSign("RSA-SHA256").update(said).sign(keys[kid].privateKey, "base64url")}`;
  };
  g.other = () => { keys.two = pair(); return keys.two; };
  g.publicPem = () => keys.one.publicKey.export({ type: "spki", format: "pem" });
  g.drop = (kid) => { delete keys[kid]; };
  /** Somebody chose an account on the page at `url`. Where the browser goes then. */
  g.choose = (url, who) => {
    const q = new URL(url).searchParams;
    for (const [k, v] of Object.entries({ client_id: CLIENT, redirect_uri: back, response_type: "code", scope: "openid email", code_challenge_method: "S256" })) if (q.get(k) !== v) throw new Error(`google: ${k}=${q.get(k)}`);
    for (const k of ["state", "nonce", "code_challenge"]) if ((q.get(k) ?? "").length < 43) throw new Error(`google: ${k}`);
    const code = `4/${randomBytes(16).toString("base64url")}`, to = new URL(back);
    codes.set(code, { challenge: q.get("code_challenge"), nonce: q.get("nonce"), who });
    to.search = new URLSearchParams({ state: q.get("state"), iss: "https://accounts.google.com", code, scope: "email openid", authuser: "0", prompt: "none" }).toString();
    return to.toString();
  };
  g.refuse = (url) => { const to = new URL(back); to.search = new URLSearchParams({ error: "access_denied", state: new URL(url).searchParams.get("state") }).toString(); return to.toString(); };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let body = "";
    for await (const c of req) body += c;
    const form = new URLSearchParams(body), json = (status, v, h = {}) => { res.writeHead(status, { "content-type": "application/json", ...h }); res.end(JSON.stringify(v)); };
    const html = (status, v) => { res.writeHead(status, { "content-type": "text/html; charset=utf-8" }); res.end(`<!doctype html><meta name=viewport content="width=device-width"><title>Imitation</title>${v}`); };
    if (url.pathname === "/certs") { g.keys++; return json(200, { keys: Object.entries(keys).map(([kid, k]) => ({ ...k.publicKey.export({ format: "jwk" }), kid, alg: "RS256", use: "sig" })) }, { "cache-control": "public, max-age=3600" }); }
    if (url.pathname === "/token") {
      g.tokens++;
      const c = codes.get(form.get("code"));
      codes.delete(form.get("code"));
      if (g.wait) await new Promise((ok) => setTimeout(ok, g.wait));
      if (form.get("client_id") !== CLIENT || form.get("client_secret") !== SECRET) return json(401, { error: "invalid_client" });
      if (!c || form.get("grant_type") !== "authorization_code" || form.get("redirect_uri") !== back || createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url") !== c.challenge) return json(400, { error: "invalid_grant" });
      const now = Math.floor(Date.now() / 1000), { email, sub = createHash("sha256").update(email).digest("hex").slice(0, 20), hd } = c.who;
      const claims = { iss: "https://accounts.google.com", azp: CLIENT, aud: CLIENT, sub, email, email_verified: true, at_hash: "x", nonce: c.nonce, iat: now, exp: now + 3600, ...(hd ? { hd } : {}), ...g.claims };
      const token = g.forge ? g.forge(claims) : g.sign({ alg: "RS256", kid: "one", typ: "JWT", ...g.header }, claims);
      return json(g.status, { access_token: "never-kept", expires_in: 3599, scope: "openid email", token_type: "Bearer", id_token: token });
    }
    if (url.pathname === "/auth") {
      g.asked.push(Object.fromEntries(url.searchParams));
      return html(200, `<h1>Not Google: a test</h1><form method=post action="/choose${esc(url.search)}"><label>Email <input name=email></label><label>Organization <input name=hd></label><label>Id <input name=sub></label><button>Continue</button></form><a href="${esc(g.refuse(url))}">Cancel</a>`);
    }
    if (url.pathname === "/choose") {
      const who = Object.fromEntries([...form].filter(([, v]) => v));
      try { res.writeHead(302, { location: g.choose(url, who) }); return res.end(); } catch (e) { return html(400, esc(e.message)); }
    }
    if (url.pathname === "/asked") return json(200, g.asked);
    html(404, "");
  });
  await new Promise((ok) => server.listen(port, host, ok));
  return Object.assign(g, { url: `http://${host}:${server.address().port}`, close: () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); }) });
}
