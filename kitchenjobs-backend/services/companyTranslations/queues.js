import { Queue, Worker } from "bullmq";
import { isValkeyReady } from "../../config/valkey.js";
import { markWorkerFailure, markWorkerStopped, markWorkerSuccess, registerWorker, runTrackedWorker } from "../../utils/workerHealth.js";

let queue = null;
let worker = null;
let reconciliationTimer = null;
let reconciliationRunning = false;

const connection = () => {
  const url = new URL(process.env.VALKEY_URL);
  return { host: url.hostname, port: Number(url.port || 6379), username: url.username || undefined, password: url.password || undefined, tls: url.protocol === "rediss:" ? {} : undefined, maxRetriesPerRequest: null };
};
const options = () => ({ connection: connection(), prefix: process.env.OPPORTUNITY_TRANSLATION_QUEUE_PREFIX || "kitchenjobs-translations" });
const getQueue = () => {
  if (!process.env.VALKEY_URL || !isValkeyReady()) return null;
  if (!queue) {
    queue = new Queue("company-translation", options());
    queue.on("error", (error) => console.error("[company-translation] queue unavailable:", error.message));
  }
  return queue;
};

export const enqueueCompanyTranslation = async ({ companyId, locale, sourceHash }) => getQueue()?.add(
  "translate-company",
  { companyId: String(companyId), locale, sourceHash },
  { jobId: `translate-company-${companyId}-${locale}-${sourceHash}`, attempts: 4, backoff: { type: "exponential", delay: 10_000 }, removeOnComplete: 500, removeOnFail: 2000 }
);

export const startCompanyTranslationWorker = async () => {
  if (!process.env.VALKEY_URL || !isValkeyReady() || worker) return;
  const { processCompanyTranslation, reconcileCompanyTranslations } = await import("./service.js");
  worker = new Worker("company-translation", ({ data }) => processCompanyTranslation(data), { ...options(), concurrency: Number(process.env.OPPORTUNITY_TRANSLATION_WORKER_CONCURRENCY || 2) });
  registerWorker("company-translation", { schedule: "BullMQ", staleAfterMs: 0 });
  registerWorker("company-translation-reconciliation", { schedule: "every 60000ms", staleAfterMs: 180000 });
  worker.on("completed", (_job, result) => markWorkerSuccess("company-translation", result));
  worker.on("failed", (job, error) => { markWorkerFailure("company-translation", error); console.error(`[company-translation] ${job?.id || "job"} failed:`, error.message); });
  worker.on("error", (error) => { markWorkerFailure("company-translation", error); console.error("[company-translation] worker unavailable:", error.message); });
  const reconcile = async () => {
    if (reconciliationRunning || !isValkeyReady()) return;
    reconciliationRunning = true;
    try { await runTrackedWorker("company-translation-reconciliation", () => reconcileCompanyTranslations()); } catch (error) { console.error("[company-translation] reconciliation failed:", error.message); } finally { reconciliationRunning = false; }
  };
  reconciliationTimer = setInterval(reconcile, 60_000);
  reconciliationTimer.unref();
  void reconcile();
};

export const stopCompanyTranslationWorker = async () => {
  clearInterval(reconciliationTimer);
  reconciliationTimer = null;
  if (worker) await worker.close();
  if (queue) await queue.close();
  markWorkerStopped("company-translation");
  markWorkerStopped("company-translation-reconciliation");
  worker = null;
  queue = null;
};
