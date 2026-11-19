import { Queue, Worker } from "bullmq";
import { isValkeyReady } from "../../config/valkey.js";
import { markWorkerFailure, markWorkerStopped, markWorkerSuccess, registerWorker } from "../../utils/workerHealth.js";

let queues = null;
let workers = [];
const lastInfrastructureError = new Map();
const reportInfrastructureError = (component, error) => {
  const message = String(error?.message || "Queue connection unavailable");
  const stableMessage = message.replace(/\s+script:\s+[a-f0-9]+.*$/i, "").trim();
  const signature = `${component}:${stableMessage}`;
  const now = Date.now();
  if (now - (lastInfrastructureError.get(signature) || 0) < 60000) return;
  lastInfrastructureError.set(signature, now);
  console.error(`[job-alert] ${component} unavailable:`, message);
};
const connection = () => {
  const url = new URL(process.env.VALKEY_URL);
  return { host: url.hostname, port: Number(url.port || 6379), username: url.username || undefined, password: url.password || undefined, tls: url.protocol === "rediss:" ? {} : undefined, maxRetriesPerRequest: null };
};
const options = () => ({ connection: connection(), prefix: process.env.JOB_ALERT_QUEUE_PREFIX || "kitchenjobs-job-alerts" });

export const getJobAlertQueues = () => {
  if (!process.env.VALKEY_URL || !isValkeyReady()) return null;
  if (!queues) {
    queues = { match: new Queue("job-alert-match", options()), email: new Queue("job-alert-email", options()), reminder: new Queue("job-alert-reminder", options()) };
    Object.entries(queues).forEach(([name, queue]) => queue.on("error", (error) => reportInfrastructureError(`${name} queue`, error)));
  }
  return queues;
};
export const enqueueJobMatching = async (jobId) => getJobAlertQueues()?.match.add("match-published-job", { jobId: String(jobId) }, { jobId: `match-${jobId}`, attempts: 3, backoff: { type: "exponential", delay: 5000 }, removeOnComplete: 500, removeOnFail: 1000 });
export const enqueueAlertEmail = async (alertId, delay = 0) => {
  const runBucket = Math.floor((Date.now() + Math.max(0, delay)) / 60000);
  return getJobAlertQueues()?.email.add("send-job-alert-email", { alertId: String(alertId) }, { jobId: `email-${alertId}-${runBucket}`, delay: Math.max(0, delay), attempts: 5, backoff: { type: "exponential", delay: 10000 }, removeOnComplete: 1000, removeOnFail: 2000 });
};
export const enqueueWhatsappReminder = async (alertId, delay) => {
  const runBucket = Math.floor((Date.now() + Math.max(0, delay)) / 60000);
  return getJobAlertQueues()?.reminder.add("send-whatsapp-reminder", { alertId: String(alertId) }, { jobId: `whatsapp-${alertId}-${runBucket}`, delay: Math.max(0, delay), attempts: 5, backoff: { type: "exponential", delay: 30000 }, removeOnComplete: 1000, removeOnFail: 2000 });
};

export const startJobAlertWorkers = async () => {
  if (!process.env.VALKEY_URL || !isValkeyReady() || workers.length) return;
  const handlers = await import("./service.js");
  const shared = { ...options(), concurrency: Number(process.env.JOB_ALERT_WORKER_CONCURRENCY || 5), limiter: { max: Number(process.env.JOB_ALERT_RATE_LIMIT_MAX || 50), duration: Number(process.env.JOB_ALERT_RATE_LIMIT_WINDOW_MS || 1000) } };
  workers = [new Worker("job-alert-match", ({ data }) => handlers.processPublishedJob(data.jobId), shared), new Worker("job-alert-email", ({ data }) => handlers.processEmailAlert(data.alertId), shared), new Worker("job-alert-reminder", ({ data }) => handlers.processWhatsappReminder(data.alertId), shared)];
  workers.forEach((worker) => {
    registerWorker(worker.name, { schedule: "BullMQ", critical: true, staleAfterMs: 0 });
    worker.on("completed", (_job, result) => markWorkerSuccess(worker.name, result));
    worker.on("failed", (job, error) => {
      markWorkerFailure(worker.name, error);
      console.error(`[job-alert] ${job?.name || "job"} failed:`, error.message);
    });
    worker.on("error", (error) => {
      markWorkerFailure(worker.name, error);
      reportInfrastructureError(`${worker.name} worker`, error);
    });
  });
  console.log("Job alert BullMQ workers started");
};
export const stopJobAlertWorkers = async () => { const names = workers.map((worker) => worker.name); await Promise.allSettled(workers.map((worker) => worker.close())); names.forEach(markWorkerStopped); workers = []; if (queues) await Promise.allSettled(Object.values(queues).map((queue) => queue.close())); queues = null; };
