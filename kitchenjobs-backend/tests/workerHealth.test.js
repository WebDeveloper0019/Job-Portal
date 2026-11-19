import test from "node:test";
import assert from "node:assert/strict";
import {
  getWorkerHealthSnapshot,
  markWorkerStopped,
  registerWorker,
  resetWorkerHealthForTests,
  runTrackedWorker,
} from "../utils/workerHealth.js";

test.beforeEach(() => resetWorkerHealthForTests());

test("worker health records successful and failed executions without secrets", async () => {
  registerWorker("invoice-delivery", { schedule: "* * * * *", critical: true, staleAfterMs: 120000 });
  await runTrackedWorker("invoice-delivery", async () => ({ processed: 2, nested: { ignored: true } }));
  await assert.rejects(
    runTrackedWorker("invoice-delivery", async () => {
      throw new Error("provider unavailable");
    }),
    /provider unavailable/
  );

  const [worker] = getWorkerHealthSnapshot();
  assert.equal(worker.name, "invoice-delivery");
  assert.equal(worker.state, "failed");
  assert.equal(worker.runCount, 2);
  assert.equal(worker.successCount, 1);
  assert.equal(worker.failureCount, 1);
  assert.deepEqual(worker.lastResult, { processed: 2 });
  assert.deepEqual(worker.lastError, { name: "Error", message: "provider unavailable" });
});

test("worker health identifies stale, stopped, and intentionally disabled workers", () => {
  registerWorker("job-expiry", { staleAfterMs: 1000 });
  registerWorker("candidate-ai", { enabled: false });
  const future = new Date(Date.now() + 2000);
  assert.equal(getWorkerHealthSnapshot({ now: future }).find((item) => item.name === "job-expiry").state, "stale");
  assert.equal(getWorkerHealthSnapshot({ now: future }).find((item) => item.name === "candidate-ai").healthy, true);
  markWorkerStopped("job-expiry");
  assert.equal(getWorkerHealthSnapshot().find((item) => item.name === "job-expiry").state, "stopped");
});

test("worker health redacts credentials from infrastructure errors", async () => {
  registerWorker("secret-worker", { schedule: "test" });
  await assert.rejects(
    runTrackedWorker("secret-worker", async () => {
      throw new Error("redis://worker:password@127.0.0.1:6379 token=private-value");
    }),
    /redis/
  );

  const [worker] = getWorkerHealthSnapshot();
  assert.doesNotMatch(worker.lastError.message, /password@|private-value/);
  assert.match(worker.lastError.message, /\[connection-redacted\]|\[redacted\]/);
});
