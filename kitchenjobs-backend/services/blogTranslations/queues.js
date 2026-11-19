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
    queue = new Queue("blog-translation", options());
    queue.on("error", (error) => console.error("[blog-translation] queue unavailable:", error.message));
  }
  return queue;
};

export const enqueueBlogTranslation = async ({ blogId, locale, sourceHash }) =>
  getQueue()?.add(
    "translate-blog",
    { blogId: String(blogId), locale, sourceHash },
    {
      jobId: `translate-blog-${blogId}-${locale}-${sourceHash}`,
      attempts: 4,
      backoff: { type: "exponential", delay: 10_000 },
      removeOnComplete: 500,
      removeOnFail: 2000,
    }
  );

export const startBlogTranslationWorker = async () => {
  if (!process.env.VALKEY_URL || !isValkeyReady() || worker) return;
  const { processBlogTranslation, reconcileBlogTranslations } = await import("./service.js");
  worker = new Worker(
    "blog-translation",
    ({ data }) => processBlogTranslation(data),
    {
      ...options(),
      concurrency: Number(process.env.OPPORTUNITY_TRANSLATION_WORKER_CONCURRENCY || 2),
    }
  );
  registerWorker("blog-translation", { schedule: "BullMQ", staleAfterMs: 0 });
  registerWorker("blog-translation-reconciliation", { schedule: "every 60000ms", staleAfterMs: 180000 });
  worker.on("completed", (_job, result) => markWorkerSuccess("blog-translation", result));
  worker.on("failed", (job, error) => { markWorkerFailure("blog-translation", error); console.error(`[blog-translation] ${job?.id || "job"} failed:`, error.message); });
  worker.on("error", (error) => { markWorkerFailure("blog-translation", error); console.error("[blog-translation] worker unavailable:", error.message); });

  const reconcile = async () => {
    if (reconciliationRunning || !isValkeyReady()) return;
    reconciliationRunning = true;
    try {
      await runTrackedWorker("blog-translation-reconciliation", () => reconcileBlogTranslations());
    } catch (error) {
      console.error("[blog-translation] reconciliation failed:", error.message);
    } finally {
      reconciliationRunning = false;
    }
  };
  reconciliationTimer = setInterval(reconcile, 60_000);
  reconciliationTimer.unref();
  void reconcile();
};

export const stopBlogTranslationWorker = async () => {
  clearInterval(reconciliationTimer);
  reconciliationTimer = null;
  if (worker) await worker.close();
  if (queue) await queue.close();
  markWorkerStopped("blog-translation");
  markWorkerStopped("blog-translation-reconciliation");
  worker = null;
  queue = null;
};
