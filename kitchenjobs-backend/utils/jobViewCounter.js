import mongoose from "mongoose";
import Job from "../models/Job.js";
import { getRedisClient, isRedisReady } from "../config/redis.js";

const ACTIVE_KEY = "metrics:job-views";
const PROCESSING_KEY = "metrics:job-views:processing";
let flushTimer = null;

const flushProcessingBatch = async (redis) => {
  const counts = await redis.hgetall(PROCESSING_KEY);
  const entries = Object.entries(counts).filter(
    ([jobId, count]) =>
      mongoose.isValidObjectId(jobId) && Number(count) > 0
  );

  if (entries.length === 0) {
    await redis.del(PROCESSING_KEY);
    return 0;
  }

  await Job.bulkWrite(
    entries.map(([jobId, count]) => ({
      updateOne: {
        filter: { _id: jobId },
        update: { $inc: { views: Number(count) } },
      },
    })),
    { ordered: false }
  );

  await redis.del(PROCESSING_KEY);
  return entries.length;
};

export const recordJobView = async (jobId) => {
  if (!jobId) return;

  if (isRedisReady()) {
    await getRedisClient().hincrby(ACTIVE_KEY, String(jobId), 1);
    return;
  }

  await Job.updateOne({ _id: jobId }, { $inc: { views: 1 } });
};

export const flushJobViews = async () => {
  if (!isRedisReady()) return 0;

  const redis = getRedisClient();

  if (await redis.exists(PROCESSING_KEY)) {
    await flushProcessingBatch(redis);
  }

  try {
    const moved = await redis.renamenx(ACTIVE_KEY, PROCESSING_KEY);
    if (!moved) return 0;
  } catch (error) {
    if (!String(error.message).includes("no such key")) throw error;
    return 0;
  }

  return flushProcessingBatch(redis);
};

export const startJobViewFlusher = () => {
  if (flushTimer) return flushTimer;

  const intervalMilliseconds = Math.max(
    Number(process.env.JOB_VIEW_FLUSH_INTERVAL_MS || 60000),
    5000
  );

  flushTimer = setInterval(() => {
    flushJobViews().catch((error) => {
      console.error("Job view flush failed:", error.message);
    });
  }, intervalMilliseconds);

  flushTimer.unref?.();
  return flushTimer;
};

export const stopJobViewFlusher = async () => {
  if (flushTimer) {
    clearInterval(flushTimer);
    flushTimer = null;
  }

  await flushJobViews();
};
