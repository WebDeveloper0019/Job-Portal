import cron from "node-cron";
import Job from "../models/Job.js";
import { bumpCacheVersion } from "./cache.js";
import { refreshCompanyActiveJobs } from "./companyWorkspace.js";
import { notifyGoogleOpportunityIndex } from "./googleIndexing.js";

let task = null;
let running = false;

export const runJobExpiryOperations = async ({
  now = new Date(),
  limit = 500,
} = {}) => {
  if (running) return { skipped: true, expired: 0 };
  running = true;
  const expiredJobs = [];

  try {
    for (let index = 0; index < limit; index += 1) {
      const job = await Job.findOneAndUpdate(
        {
          status: "active",
          $or: [
            { expiresAt: { $lte: now } },
            { jobType: "internship", "internshipDetails.applicationDeadline": { $lte: now } },
          ],
        },
        { $set: { status: "expired" } },
        { returnDocument: "after", sort: { expiresAt: 1 } }
      ).select("slug jobType companyId");
      if (!job) break;
      expiredJobs.push(job);
    }

    if (expiredJobs.length) {
      await bumpCacheVersion("jobs");
      const companyIds = [
        ...new Set(
          expiredJobs.map((job) => String(job.companyId || "")).filter(Boolean)
        ),
      ];
      await Promise.all(
        companyIds.map((companyId) => refreshCompanyActiveJobs(companyId))
      );
      await Promise.all(
        expiredJobs.map((job) =>
          notifyGoogleOpportunityIndex(job, "URL_DELETED")
        )
      );
    }

    return { skipped: false, expired: expiredJobs.length };
  } finally {
    running = false;
  }
};

export const startJobExpiryOperations = () => {
  if (task || process.env.JOB_EXPIRY_OPERATIONS_ENABLED === "false") return task;
  task = cron.schedule(
    process.env.JOB_EXPIRY_OPERATIONS_CRON || "*/15 * * * *",
    () =>
      runJobExpiryOperations().catch((error) =>
        console.error("Job expiry operations failed:", error.message)
      )
  );
  return task;
};

export const stopJobExpiryOperations = () => {
  if (task) task.stop();
  task = null;
};
