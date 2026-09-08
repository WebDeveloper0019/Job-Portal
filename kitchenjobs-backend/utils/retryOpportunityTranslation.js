import "../config/loadEnv.js";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";
import OpportunityTranslation from "../models/OpportunityTranslation.js";
import { isLiveLocale, defaultLocale } from "../config/localeRegistry.js";
import {
  buildOpportunityTranslationSource,
  getOpportunityContentHash,
} from "./opportunityTranslator.js";
import { processOpportunityTranslation } from "../services/opportunityTranslations/service.js";

const jobId = String(process.argv[2] || "").trim();
const locale = String(process.argv[3] || "hi").trim().toLowerCase();

if (!mongoose.isValidObjectId(jobId)) {
  throw new Error("Usage: npm run retry:opportunity-translation -- <job-id> [locale]");
}
if (!isLiveLocale(locale) || locale === defaultLocale) {
  throw new Error(`Locale ${locale || "(empty)"} is not a live translation locale`);
}

try {
  await connectDB();
  const job = await Job.findById(jobId).lean();
  if (!job) throw new Error(`Opportunity ${jobId} was not found`);

  const sourceHash = getOpportunityContentHash(
    buildOpportunityTranslationSource(job, job.screeningQuestions || [])
  );
  await OpportunityTranslation.updateOne(
    { job: jobId, locale },
    {
      $set: {
        sourceHash,
        status: "pending",
        lastError: "",
        retryCount: 0,
      },
    },
    { upsert: true }
  );

  await processOpportunityTranslation({ jobId, locale, sourceHash });
  const result = await OpportunityTranslation.findOne({ job: jobId, locale })
    .select("status retryCount lastError generatedAt")
    .lean();
  console.log(JSON.stringify({ jobId, locale, ...result }, null, 2));
} finally {
  await mongoose.disconnect();
}
