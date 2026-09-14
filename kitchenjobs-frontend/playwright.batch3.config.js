import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "seo-batch3.spec.js",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  reporter: "list",
  outputDir: ".next-batch3-results",
  use: { baseURL: "http://127.0.0.1:3221", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    { command: "node e2e/fixtures/seo-api.mjs", url: "http://127.0.0.1:5310/health", reuseExistingServer: false, timeout: 30000 },
    { command: "node .next/standalone/server.js", url: "http://127.0.0.1:3221/en/about", reuseExistingServer: false, timeout: 120000,
      env: { PORT: "3221", HOSTNAME: "127.0.0.1", BACKEND_API_URL: "http://127.0.0.1:5310/api/v1", PROXY_SHARED_SECRET: "batch3-local-test-secret-not-a-real-credential", NEXT_PUBLIC_SITE_URL: "https://kitchenjobs.in" } },
  ],
});
