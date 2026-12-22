import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev badge sits over the bottom sheet's controls on phones; errors still show in the overlay.
  devIndicators: false,
  // two root layouts ((site) in English, [lang] for the localized pages) share one 404 for unknown URLs
  experimental: { globalNotFound: true },
  // Chromium stays out of the server bundle so the binary is traced as a file, and only into the
  // two routes that render a letter. A broader include put the ~70MB binary on the shared function
  // that also serves .well-known, the API, and the link preview (about 160MB, twice per deployment).
  // PGlite finds its own files next to its code; it is only for development and tests.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core", "@electric-sql/pglite"],
  compiler: {
    // Turbopack writes route traces and skips outputFileTracingIncludes. The Vercel adapter then
    // reads those traces, so the patch has to land in this hook.
    async runAfterProductionCompile({ distDir }) {
      const { createRequire } = await import("node:module");
      const { join } = await import("node:path");
      const require = createRequire(join(process.cwd(), "package.json"));
      const { tightenServerTraces } = require(join(process.cwd(), "scripts/tighten-traces.cjs"));
      await tightenServerTraces(distDir);
    },
  },
  outputFileTracingIncludes: {
    // The real package path, beside the traced JavaScript. The node_modules/@sparticuz symlink is the same
    // files again, and listing both is what doubled the binary.
    "/api/v1/letters/[id]/image": ["./node_modules/.pnpm/@sparticuz+chromium@*/node_modules/@sparticuz/chromium/bin/**"],
    "/api/v1/letters/[id]/images.zip": ["./node_modules/.pnpm/@sparticuz+chromium@*/node_modules/@sparticuz/chromium/bin/**"],
  },
  outputFileTracingExcludes: {
    // every route except the two renderers (the braces are one picomatch pattern; [id] is literal)
    "!{/api/v1/letters/\\[id\\]/image,/api/v1/letters/\\[id\\]/images.zip}": [
      "./node_modules/@sparticuz/chromium/**",
      "./node_modules/.pnpm/@sparticuz+chromium@*/**",
      "./node_modules/puppeteer-core/**",
      "./node_modules/.pnpm/puppeteer-core@*/**",
    ],
    // local letters and uploads; production reads Blob. Never ship a dev .data directory.
    "*": ["./.data/**", "./node_modules/@electric-sql/**", "./node_modules/.pnpm/@electric-sql+pglite@*/**"],
  },
  async headers() {
    // Only what can't break a page: where scripts may come from needs a nonce or a list of its own (see README).
    const policy = (value: string) => [{ key: "Content-Security-Policy", value }];
    return [
      { source: "/:path*", headers: [...policy("object-src 'none'; base-uri 'self'; form-action 'self'"), { key: "X-Content-Type-Options", value: "nosniff" }] },
      // nobody can put our buttons (delete everything, send) under theirs. A letter can be shown inside another site.
      { source: "/:path((?!c/).*)", headers: policy("object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'") },
      // pictures of letters are as private as the letters: search engines don't list them
      ...["/api/file/:name", "/api/media", "/api/v1/letters/:id/image", "/c/:id/preview.png"].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex" }] })),
      // The wizard's first screen is the same for everybody: only ?kind, ?style and ?lang change it, and nothing of
      // anyone's is on it. It is rendered per request because it reads those, so Vercel's network keeps each answer for
      // a day (a new deployment starts over). Browsers and other caches still keep nothing. Not ISR: no reads or writes.
      { source: "/new", headers: [{ key: "Vercel-CDN-Cache-Control", value: "max-age=86400" }] },
    ];
  },
  async redirects() {
    // link previews moved to a route that can read the guest (?g=)
    return [
      { source: "/c/:id/opengraph-image", destination: "/c/:id/preview.png", permanent: true },
      // the site preview became a plain route every page names (app/og.png); chats cached the old URL
      { source: "/opengraph-image", destination: "/og.png", permanent: true },
    ];
  },
};

export default nextConfig;
