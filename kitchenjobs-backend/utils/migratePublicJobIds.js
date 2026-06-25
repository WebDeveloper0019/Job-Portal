import "dotenv/config";
import mongoose from "mongoose";
import slugify from "slugify";
import connectDB from "../config/connectDB.js";
import { closeValkey, connectValkey } from "../config/valkey.js";
import Job from "../models/Job.js";
import { bumpCacheVersion } from "./cache.js";
import {
  extractPublicJobId,
  generatePublicJobId,
  getPublicIdPrefix,
} from "./publicJobId.js";

const canonicalSlug = (job, publicId) => {
  const seo = slugify(`${job.title} ${job.location?.city || ""}`, {
    lower: true,
    strict: true,
    trim: true,
  });
  return `${seo || "opportunity"}-${publicId}`;
};

const migrate = async () => {
  await connectDB();
  await connectValkey();

  const jobs = await Job.find({}).select(
    "_id title slug publicId jobType location.city"
  );
  const used = new Set(
    jobs.map((job) => job.publicId).filter(Boolean).map(String)
  );
  const counters = { job: 1, intern: 1 };
  const operations = [];

  for (const job of jobs) {
    let publicId = job.publicId || extractPublicJobId(job.slug);
    const prefix = getPublicIdPrefix(job.jobType);

    if (!publicId || !publicId.startsWith(`${prefix}-`) || used.has(publicId) && publicId !== job.publicId) {
      do {
        const numericId = `${prefix}-${String(counters[prefix]++).padStart(
          3,
          "0"
        )}`;
        publicId = used.has(numericId)
          ? generatePublicJobId(job.jobType)
          : numericId;
      } while (used.has(publicId));
    }

    used.add(publicId);
    const slug = canonicalSlug(job, publicId);
    if (job.publicId !== publicId || job.slug !== slug) {
      operations.push({
        updateOne: {
          filter: { _id: job._id },
          update: { $set: { publicId, slug } },
        },
      });
    }
  }

  if (operations.length) {
    await Job.bulkWrite(operations, { ordered: true });
    await bumpCacheVersion("jobs");
  }

  console.log(
    `Migrated ${operations.length} of ${jobs.length} opportunities to permanent public IDs.`
  );
};

migrate()
  .catch((error) => {
    console.error("Public job ID migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeValkey().catch(() => {});
    await mongoose.connection.close().catch(() => {});
  });
