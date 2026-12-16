// Lets plain Node run the server code in src/ (node --import ./scripts/ts.mjs …): TypeScript, "@/…" and
// imports without an extension. With FAKE_BLOB=1, Vercel Blob is the in-memory one in tests/blob.mjs;
// with FAKE_NEXT=1, cookies and `after` are the ones in tests/next.mjs.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EMPTY = "data:text/javascript,";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "server-only") return { url: EMPTY, shortCircuit: true };
    if (process.env.FAKE_NEXT && (spec === "next/headers" || spec === "next/server") && !ctx.parentURL?.includes("/node_modules/")) return { url: pathToFileURL(join(ROOT, "tests/next.mjs")).href, shortCircuit: true };
    if (spec === "@vercel/blob" && process.env.FAKE_BLOB) return { url: pathToFileURL(join(ROOT, "tests/blob.mjs")).href, shortCircuit: true };
    const own = ctx.parentURL?.startsWith("file:") && !ctx.parentURL.includes("/node_modules/");
    if (own && (spec.startsWith("@/") || spec.startsWith("."))) {
      const base = spec.startsWith("@/") ? join(ROOT, "src", spec.slice(2)) : join(dirname(fileURLToPath(ctx.parentURL)), spec);
      for (const file of [base + ".ts", base + ".tsx", join(base, "index.ts")]) if (existsSync(file)) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith("next/")) return next(`${spec}.js`, ctx);
      throw e;
    }
  },
  load(url, ctx, next) {
    if (!/\.tsx?$/.test(url) || url.includes("/node_modules/")) return next(url, ctx);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
