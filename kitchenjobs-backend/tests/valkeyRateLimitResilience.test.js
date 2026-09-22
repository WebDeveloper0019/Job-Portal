import test from "node:test";
import assert from "node:assert/strict";
import { withValkeyDeadline } from "../middlewares/valkeyRateLimit.js";

test("a stalled Valkey operation is bounded instead of freezing API requests", async () => {
  const startedAt = Date.now();

  await assert.rejects(
    withValkeyDeadline(new Promise(() => {}), 25),
    (error) => error?.code === "VALKEY_OPERATION_TIMEOUT"
  );

  assert.ok(Date.now() - startedAt < 500);
});
