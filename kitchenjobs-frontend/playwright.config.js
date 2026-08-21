import { defineConfig, devices } from "@playwright/test";

const e2ePort = Number(process.env.E2E_PORT || 3100);
const e2eBaseUrl = `http://127.0.0.1:${e2ePort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  timeout: 60000,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: e2eBaseUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port ${e2ePort}`,
    url: `${e2eBaseUrl}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    gracefulShutdown: { signal: "SIGINT", timeout: 1000 },
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      BACKEND_API_URL: "http://127.0.0.1:5000/api/v1",
      PROXY_SHARED_SECRET: "e2e-proxy-secret-with-more-than-thirty-two-characters",
      NEXT_PUBLIC_SITE_URL: e2eBaseUrl,
    },
  },
});
