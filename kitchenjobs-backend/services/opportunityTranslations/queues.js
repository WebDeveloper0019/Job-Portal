import { Queue, Worker } from "bullmq";
import { isValkeyReady } from "../../config/valkey.js";
import { markWorkerFailure, markWorkerStopped, markWorkerSuccess, registerWorker, runTrackedWorker } from "../../utils/workerHealth.js";

let queue = null;
let worker = null;
let reconciliationTimer = null;
let reconciliationRunning = false;

const connection = () => {
  const url = new URL(process.env.VALKEY_URL);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || undefined,
    password: url.password || undefined,
    tls: url.protocol === "rediss:" ? {} : undefined,
    maxRetriesPerRequest: null,
  };
};

const options = () => ({
  connection: connection(),
  prefix: process.env.OPPORTUNITY_TRANSLATION_QUEUE_PREFIX || "kitchenjobs-translations",
});

const getQueue = () => {
  if (!process.env.VALKEY_URL || !isValkeyReady()) return null;
  if (!queue) {
    queue = new Queue("opportunity-translation", options());
    queue.on("error", (error) => console.error("[translation] queue unavailable:", error.message));
  }
  return queue;
};

export const enqueueOpportunityTranslation = async ({ jobId, locale, sourceHash }) => {
  const translationQueue = getQueue();
  if (!translationQueue) return null;
  return translationQueue.add(
    "translate-opportunity",
    { jobId: String(jobId), locale, sourceHash },
    {
      jobId: `translate-${jobId}-${locale}-${sourceHash}`,
      attempts: 4,
      backoff: { type: "exponential", delay: 10_000 },
      removeOnComplete: 500,
      removeOnFail: 2000,
    }
  );
};

export const startOpportunityTranslationWorker = async () => {
  if (!process.env.VALKEY_URL || !isValkeyReady() || worker) return;
  const { processOpportunityTranslation, reconcileOpportunityTranslations } = await import("./service.js");
  worker = new Worker(
    "opportunity-translation",
    ({ data }) => processOpportunityTranslation(data),
    { ...options(), concurrency: Number(process.env.OPPORTUNITY_TRANSLATION_WORKER_CONCURRENCY || 2) }
  );
  registerWorker("opportunity-translation", { schedule: "BullMQ", staleAfterMs: 0 });
  registerWorker("opportunity-translation-reconciliation", { schedule: "every 60000ms", staleAfterMs: 180000 });
  worker.on("completed", (_job, result) => markWorkerSuccess("opportunity-translation", result));
  worker.on("failed", (job, error) => { markWorkerFailure("opportunity-translation", error); console.error(`[translation] ${job?.id || "job"} failed:`, error.message); });
  worker.on("error", (error) => { markWorkerFailure("opportunity-translation", error); console.error("[translation] worker unavailable:", error.message); });
  const reconcile = async () => {
    if (reconciliationRunning || !isValkeyReady()) return;
    reconciliationRunning = true;
    try { await runTrackedWorker("opportunity-translation-reconciliation", () => reconcileOpportunityTranslations()); }
    catch (error) { console.error("[translation] reconciliation failed:", error.message); }
    finally { reconciliationRunning = false; }
  };
  reconciliationTimer = setInterval(reconcile, 60_000);
  reconciliationTimer.unref();
  void reconcile();
};

export const stopOpportunityTranslationWorker = async () => {
  clearInterval(reconciliationTimer);
  reconciliationTimer = null;
  if (worker) await worker.close();
  if (queue) await queue.close();
  markWorkerStopped("opportunity-translation");
  markWorkerStopped("opportunity-translation-reconciliation");
  worker = null;
  queue = null;
};
