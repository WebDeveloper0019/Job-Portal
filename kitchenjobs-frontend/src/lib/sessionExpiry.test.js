import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { accessTokenNeedsRefresh } from "./sessionExpiry.js";

const srcRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const tokenWithExpiry = (exp) => {
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `header.${payload}.signature`;
};

test("server navigation refreshes expired and nearly expired access tokens", () => {
  const now = 2_000_000_000;
  assert.equal(accessTokenNeedsRefresh(tokenWithExpiry(now - 1), now), true);
  assert.equal(accessTokenNeedsRefresh(tokenWithExpiry(now + 30), now), true);
  assert.equal(accessTokenNeedsRefresh(tokenWithExpiry(now + 600), now), false);
});

test("missing or malformed access tokens use the refresh session", () => {
  assert.equal(accessTokenNeedsRefresh(""), true);
  assert.equal(accessTokenNeedsRefresh("not-a-token"), true);
});

test("transient auth failures preserve the last confirmed client session", () => {
  const apiClient = readFileSync(join(srcRoot, "lib", "apiClient.js"), "utf8");
  const providers = readFileSync(join(srcRoot, "app", "providers.jsx"), "utf8");
  const proxy = readFileSync(join(srcRoot, "proxy.js"), "utf8");

  assert.match(apiClient, /\/\/ Network timeouts[\s\S]*?return null;/);
  assert.doesNotMatch(apiClient, /SESSION_REFRESH_FAILED/);
  assert.doesNotMatch(providers, /catch\s*\{\s*applyUser\(null\)/s);
  assert.match(proxy, /accessTokenNeedsRefresh\(accessToken\)/);
  assert.match(proxy, /requestRefreshes\.has\(refreshToken\)/);
});
