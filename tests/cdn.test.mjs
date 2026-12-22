// What next.config lets Vercel's network keep: the wizard's first screen, and nothing of anyone's.
import assert from "node:assert/strict";
import { test } from "node:test";

const { default: config } = await import("../next.config.ts");
const rules = await config.headers();
const CDN = /^(vercel-cdn-cache-control|cdn-cache-control|cache-control)$/i;
const cached = rules.filter((r) => r.headers.some((h) => CDN.test(h.key)));

test("only /new is kept by the network, for a day, by Vercel alone", () => {
  assert.deepEqual(cached.map((r) => r.source), ["/new"]);
  assert.deepEqual(cached[0].headers, [{ key: "Vercel-CDN-Cache-Control", value: "max-age=86400" }]);
  assert.equal(cached[0].has, undefined);
});

test("letters, edit links, answers and accounts are never kept by a shared cache from here", () => {
  // the patterns path-to-regexp style sources could reach; none of them may be under a rule that caches
  const privateish = ["/c/abc", "/c/abc/answer", "/e/abc", "/edit/abc", "/edit/abc/invite", "/render/abc", "/api/card/abc", "/api/account", "/api/reply", "/api/file/a.jpg"];
  const match = (source, path) => new RegExp(`^${source.replace(/:\w+\*/g, ".*").replace(/:\w+/g, "[^/]+")}$`).test(path);
  for (const path of privateish) for (const r of cached) assert.ok(!match(r.source, path), `${r.source} would cache ${path}`);
});
