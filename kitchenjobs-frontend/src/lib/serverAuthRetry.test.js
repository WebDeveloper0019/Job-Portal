import test from "node:test";
import assert from "node:assert/strict";
import {
  getServerAuthRetryDelay,
  isTemporaryServerAuthStatus,
  SERVER_AUTH_RETRY_DELAYS_MS,
} from "./serverAuthRetry.js";

test("server authentication survives short backend restarts with bounded backoff", () => {
  assert.deepEqual(SERVER_AUTH_RETRY_DELAYS_MS, [250, 750, 1500]);
  assert.equal(getServerAuthRetryDelay(0), 250);
  assert.equal(getServerAuthRetryDelay(2), 1500);
  assert.equal(getServerAuthRetryDelay(3), null);
});

test("only temporary auth failures are retried", () => {
  for (const status of [0, 429, 500, 503]) assert.equal(isTemporaryServerAuthStatus(status), true);
  for (const status of [200, 400, 401, 403, 404]) assert.equal(isTemporaryServerAuthStatus(status), false);
});
