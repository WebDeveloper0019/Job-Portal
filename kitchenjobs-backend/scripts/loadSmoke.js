import { performance } from "node:perf_hooks";

const target = String(
  process.env.LOAD_TEST_URL || "http://127.0.0.1:5000/api/v1/jobs?limit=9"
).trim();
const concurrency = Math.max(1, Number(process.env.LOAD_TEST_CONCURRENCY || 20));
const durationSeconds = Math.max(1, Number(process.env.LOAD_TEST_DURATION_SECONDS || 15));
const timeoutMs = Math.max(100, Number(process.env.LOAD_TEST_TIMEOUT_MS || 5_000));
const targetUrl = new URL(target);

if (
  !["127.0.0.1", "localhost", "::1"].includes(targetUrl.hostname) &&
  process.env.LOAD_TEST_ALLOW_REMOTE !== "true"
) {
  throw new Error(
    "Remote load tests are disabled. Set LOAD_TEST_ALLOW_REMOTE=true only with explicit authorization."
  );
}

const deadline = performance.now() + durationSeconds * 1_000;
const latencies = [];
const statuses = new Map();
let networkErrors = 0;

const worker = async () => {
  while (performance.now() < deadline) {
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(targetUrl, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": "KitchenJobs-Load-Smoke/1.0" },
      });
      await response.arrayBuffer();
      statuses.set(response.status, (statuses.get(response.status) || 0) + 1);
    } catch {
      networkErrors += 1;
    } finally {
      clearTimeout(timeout);
      latencies.push(performance.now() - startedAt);
    }
  }
};

const startedAt = performance.now();
await Promise.all(Array.from({ length: concurrency }, worker));
const elapsedSeconds = (performance.now() - startedAt) / 1_000;
latencies.sort((left, right) => left - right);
const percentile = (value) => {
  if (!latencies.length) return 0;
  const index = Math.min(
    latencies.length - 1,
    Math.ceil((value / 100) * latencies.length) - 1
  );
  return Number(latencies[index].toFixed(2));
};

const total = latencies.length;
const successful = [...statuses.entries()]
  .filter(([status]) => status >= 200 && status < 400)
  .reduce((sum, [, count]) => sum + count, 0);

console.log(
  JSON.stringify(
    {
      target: targetUrl.toString(),
      concurrency,
      elapsedSeconds: Number(elapsedSeconds.toFixed(2)),
      totalRequests: total,
      requestsPerSecond: Number((total / elapsedSeconds).toFixed(2)),
      successfulRequests: successful,
      networkErrors,
      statuses: Object.fromEntries([...statuses.entries()].sort()),
      latencyMs: {
        p50: percentile(50),
        p95: percentile(95),
        p99: percentile(99),
        max: percentile(100),
      },
    },
    null,
    2
  )
);

if (networkErrors > 0 || successful !== total) process.exitCode = 1;
