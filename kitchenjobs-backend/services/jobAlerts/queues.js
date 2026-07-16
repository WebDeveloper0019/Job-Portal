import { Queue, Worker } from "bullmq";

let queues = null;
let workers = [];
const connection = () => {
  const url = new URL(process.env.VALKEY_URL);
  return { host: url.hostname, port: Number(url.port || 6379), username: url.username || undefined, password: url.password || undefined, tls: url.protocol === "rediss:" ? {} : undefined, maxRetriesPerRequest: null };
};
const options = () => ({ connection: connection(), prefix: process.env.JOB_ALERT_QUEUE_PREFIX || "kitchenjobs-job-alerts" });

export const getJobAlertQueues = () => {
  if (!process.env.VALKEY_URL) return null;
  if (!queues) queues = { match: new Queue("job-alert-match", options()), email: new Queue("job-alert-email", options()), reminder: new Queue("job-alert-reminder", options()) };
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
  if (!process.env.VALKEY_URL || workers.length) return;
  const handlers = await import("./service.js");
  const shared = { ...options(), concurrency: Number(process.env.JOB_ALERT_WORKER_CONCURRENCY || 5), limiter: { max: Number(process.env.JOB_ALERT_RATE_LIMIT_MAX || 50), duration: Number(process.env.JOB_ALERT_RATE_LIMIT_WINDOW_MS || 1000) } };
  workers = [new Worker("job-alert-match", ({ data }) => handlers.processPublishedJob(data.jobId), shared), new Worker("job-alert-email", ({ data }) => handlers.processEmailAlert(data.alertId), shared), new Worker("job-alert-reminder", ({ data }) => handlers.processWhatsappReminder(data.alertId), shared)];
  workers.forEach((worker) => worker.on("failed", (job, error) => console.error(`[job-alert] ${job?.name || "job"} failed:`, error.message)));
  console.log("Job alert BullMQ workers started");
};
export const stopJobAlertWorkers = async () => { await Promise.allSettled(workers.map((worker) => worker.close())); workers = []; if (queues) await Promise.allSettled(Object.values(queues).map((queue) => queue.close())); queues = null; };
