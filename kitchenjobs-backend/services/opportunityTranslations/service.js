import Job from "../../models/Job.js";
import OpportunityTranslation from "../../models/OpportunityTranslation.js";
import { liveLocales } from "../../config/localeRegistry.js";
import {
  buildOpportunityTranslationSource,
  generateOpportunityTranslation,
  getOpportunityContentHash,
} from "../../utils/opportunityTranslator.js";
import { enqueueOpportunityTranslation } from "./queues.js";

const targetLocales = liveLocales.filter((locale) => locale !== "en");

export const prepareOpportunityTranslations = async (jobId) => {
  const job = await Job.findById(jobId).lean();
  if (!job) return;
  const source = buildOpportunityTranslationSource(job, job.screeningQuestions || []);
  const sourceHash = getOpportunityContentHash(source);
  const sourceVersion = job.translationSourceHash === sourceHash
    ? Number(job.translationSourceVersion || 1)
    : Number(job.translationSourceVersion || 0) + 1;

  if (job.translationSourceHash !== sourceHash) {
    await Job.updateOne({ _id: job._id }, { $set: { translationSourceHash: sourceHash, translationSourceVersion: sourceVersion } });
  }

  await Promise.all(targetLocales.map(async (locale) => {
    const existing = await OpportunityTranslation.findOne({ job: job._id, locale }).lean();
    if (existing?.sourceHash === sourceHash) {
      if (["generated", "reviewed"].includes(existing.status) || existing.retryCount >= 4) return;
      await enqueueOpportunityTranslation({ jobId: job._id, locale, sourceHash });
      return;
    }
    await OpportunityTranslation.updateOne(
      { job: job._id, locale },
      {
        $set: {
          sourceHash,
          sourceVersion,
          status: existing?.content ? "outdated" : "pending",
          lastError: "",
          retryCount: 0,
        },
      },
      { upsert: true }
    );
    await enqueueOpportunityTranslation({ jobId: job._id, locale, sourceHash });
  }));
};

export const processOpportunityTranslation = async ({ jobId, locale, sourceHash }) => {
  const job = await Job.findById(jobId).lean();
  if (!job || !targetLocales.includes(locale)) return;
  const source = buildOpportunityTranslationSource(job, job.screeningQuestions || []);
  const currentHash = getOpportunityContentHash(source);
  if (currentHash !== sourceHash) {
    await prepareOpportunityTranslations(jobId);
    return;
  }

  try {
    const content = await generateOpportunityTranslation(job, locale, job.screeningQuestions || []);
    if (!content) throw new Error("Translation provider returned no valid content");
    const latest = await Job.findById(jobId).lean();
    if (!latest || getOpportunityContentHash(buildOpportunityTranslationSource(latest, latest.screeningQuestions || [])) !== sourceHash) {
      await prepareOpportunityTranslations(jobId);
      return;
    }
    content.screeningQuestions = content.screeningQuestions.map((question, index) => ({
      ...question,
      id: String(job.screeningQuestions[index]._id || job.screeningQuestions[index].id),
      sourceHash: getOpportunityContentHash(source.screeningQuestions[index]),
    }));
    const existing = await OpportunityTranslation.findOne({ job: jobId, locale }).lean();
    await OpportunityTranslation.updateOne(
      { job: jobId, locale, sourceHash },
      {
        $set: {
          content,
          contentSourceHash: sourceHash,
          ...(existing?.content ? { previousContent: existing.content } : {}),
          status: "generated",
          generatedAt: new Date(),
          lastError: "",
          retryCount: 0,
        },
      }
    );
  } catch (error) {
    await OpportunityTranslation.updateOne(
      { job: jobId, locale, sourceHash },
      { $set: { status: "failed", lastError: String(error.message || error).slice(0, 1000) }, $inc: { retryCount: 1 } }
    );
    throw error;
  }
};

// Repair jobs missed between a save and enqueue, in bounded batches.
let reconciliationCursor = null;
export async function reconcileOpportunityTranslations() {
  if (!process.env.GEMINI_API_KEY) return;
  const jobs = await Job.find(reconciliationCursor ? { _id: { $gt: reconciliationCursor } } : {})
    .sort({ _id: 1 }).limit(50).select("_id").lean();
  for (const job of jobs) await prepareOpportunityTranslations(job._id);
  reconciliationCursor = jobs.length === 50 ? jobs[jobs.length - 1]._id : null;
}
