import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) =>
  readFile(new URL(path, import.meta.url), "utf8");

test("backend runtime uses Valkey configuration and lifecycle", async () => {
  const [config, server, app] = await Promise.all([
    read("../config/valkey.js"),
    read("../server.js"),
    read("../app.js"),
  ]);

  assert.match(config, /process\.env\.VALKEY_URL/);
  assert.match(config, /VALKEY_KEY_PREFIX/);
  assert.match(config, /health:write:/);
  assert.match(config, /Valkey connected and writable/);
  assert.match(server, /connectValkey/);
  assert.match(server, /closeValkey/);
  assert.match(server, /if \(valkeyClient\)/);
  assert.match(server, /Valkey-backed job views and job-alert queues disabled: Valkey is unavailable or read-only/);
  assert.match(app, /valkeyRateLimit/);
  assert.doesNotMatch(server, /connectRedis|closeRedis/);
});

test("cache, registration and view-counter modules use Valkey abstraction", async () => {
  const sources = await Promise.all([
    read("../utils/cache.js"),
    read("../utils/pendingRegistrationStore.js"),
    read("../utils/jobViewCounter.js"),
  ]);

  for (const source of sources) {
    assert.match(source, /getValkeyClient|isValkeyReady/);
    assert.doesNotMatch(source, /getRedisClient|isRedisReady/);
  }
});
