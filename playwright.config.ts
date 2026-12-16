import { defineConfig, type Project } from "@playwright/test";

/**
 * End-to-end tests of the main journey. They run against a production build with local storage only: the
 * Blob settings are blanked, so nothing here can reach a real store whatever is in .env.local. Accounts use the
 * embedded Postgres, in .data/pg.
 */
/** E2E_REUSE=1 uses servers that are already up on this port and the next. */
const PORT = Number(process.env.E2E_PORT ?? 4330);
/** E2E_BROWSER=webkit runs the same tests on Safari's engine. */
const browserName = process.env.E2E_BROWSER === "webkit" ? "webkit" : "chromium";
const baseURL = `http://localhost:${PORT}`;

const env = {
  BLOB_READ_WRITE_TOKEN: "", BLOB_STORE_ID: "",
  // emails are written to .data/outbox, never sent; a high cap, so the tests of one day don't use it up
  RESEND_API_KEY: "", EMAIL_OUTBOX: "on", EMAIL_DAILY_CAP: "100000",
  ACCOUNT_SECRET: "", // a made-up one, only ever used with the embedded database
  NEXT_PUBLIC_ASSISTANT: "on", NEXT_PUBLIC_SITE_URL: baseURL,
};

const size = (width: number, height: number): Project => {
  const phone = width < 500;
  return { name: String(width), use: { browserName, viewport: { width, height }, isMobile: phone, hasTouch: phone } };
};

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: true,
  workers: 3,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL, locale: "es-ES", timezoneId: "Europe/Madrid", trace: "retain-on-failure" },
  projects: [size(320, 640), size(390, 844), size(1024, 768), size(1280, 900), size(1440, 900), size(1920, 1080)],
  webServer: [
    { command: `pnpm exec next build && pnpm exec next start -p ${PORT}`, url: baseURL, timeout: 300_000, reuseExistingServer: !!process.env.E2E_REUSE, env: { ...env, DATABASE_URL: "local" } },
    // the same build with no database: the app without accounts
    { command: `until curl -sf ${baseURL}/robots.txt >/dev/null; do sleep 1; done; pnpm exec next start -p ${PORT + 1}`, url: `http://localhost:${PORT + 1}`, timeout: 330_000, reuseExistingServer: !!process.env.E2E_REUSE, env: { ...env, DATABASE_URL: "" } },
  ],
});
