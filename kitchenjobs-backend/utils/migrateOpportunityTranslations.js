import "../config/loadEnv.js";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";
import mongoose from "mongoose";
import { liveLocales, defaultLocale } from "../config/localeRegistry.js";
import { connectValkey, closeValkey } from "../config/valkey.js";
import { stopOpportunityTranslationWorker } from "../services/opportunityTranslations/queues.js";
import { prepareOpportunityTranslations } from "../services/opportunityTranslations/service.js";

const applyChanges = process.argv.includes("--apply");
await connectDB();
const opportunities = await Job.countDocuments({});

if (applyChanges) {
  await connectValkey();
  for await (const job of Job.find({}).select("_id").lean().cursor()) await prepareOpportunityTranslations(job._id);
}

console.log(JSON.stringify({
  mode: applyChanges ? "prepared-for-queue" : "dry-run",
  opportunities,
  liveTargetLocales: liveLocales.filter((locale) => locale !== defaultLocale),
}));
await stopOpportunityTranslationWorker();
await closeValkey();
await mongoose.disconnect();
