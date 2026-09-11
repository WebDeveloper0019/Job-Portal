import Company from "../../models/Company.js";
import CompanyTranslation from "../../models/CompanyTranslation.js";
import { liveLocales } from "../../config/localeRegistry.js";
import { buildCompanyTranslationSource, generateCompanyTranslation, getCompanyContentHash } from "../../utils/companyTranslator.js";
import { enqueueCompanyTranslation } from "./queues.js";

const targetLocales = liveLocales.filter((locale) => locale !== "en");

export const prepareCompanyTranslations = async (companyId) => {
  const company = await Company.findById(companyId).lean();
  if (!company) return;
  const sourceHash = getCompanyContentHash(buildCompanyTranslationSource(company));
  await Promise.all(targetLocales.map(async (locale) => {
    const existing = await CompanyTranslation.findOne({ company: company._id, locale }).lean();
    if (existing?.sourceHash === sourceHash) {
      if (["generated", "reviewed"].includes(existing.status) || existing.retryCount >= 4) return;
      await enqueueCompanyTranslation({ companyId: company._id, locale, sourceHash });
      return;
    }
    await CompanyTranslation.updateOne(
      { company: company._id, locale },
      { $set: { sourceHash, sourceVersion: Number(existing?.sourceVersion || 0) + 1, status: existing?.content ? "outdated" : "pending", lastError: "", retryCount: 0 } },
      { upsert: true }
    );
    await enqueueCompanyTranslation({ companyId: company._id, locale, sourceHash });
  }));
};

export const processCompanyTranslation = async ({ companyId, locale, sourceHash }) => {
  const company = await Company.findById(companyId).lean();
  if (!company || !targetLocales.includes(locale)) return;
  if (getCompanyContentHash(buildCompanyTranslationSource(company)) !== sourceHash) return prepareCompanyTranslations(companyId);
  try {
    const content = await generateCompanyTranslation(company, locale);
    if (!content) throw new Error("Translation provider returned no valid company content");
    const latest = await Company.findById(companyId).lean();
    if (!latest || getCompanyContentHash(buildCompanyTranslationSource(latest)) !== sourceHash) return prepareCompanyTranslations(companyId);
    const existing = await CompanyTranslation.findOne({ company: companyId, locale }).lean();
    await CompanyTranslation.updateOne(
      { company: companyId, locale, sourceHash },
      { $set: { content, contentSourceHash: sourceHash, ...(existing?.content ? { previousContent: existing.content } : {}), status: "generated", generatedAt: new Date(), lastError: "", retryCount: 0 } }
    );
  } catch (error) {
    await CompanyTranslation.updateOne(
      { company: companyId, locale, sourceHash },
      { $set: { status: "failed", lastError: String(error.message || error).slice(0, 1000) }, $inc: { retryCount: 1 } }
    );
    throw error;
  }
};

let reconciliationCursor = null;
export async function reconcileCompanyTranslations() {
  if (!process.env.GEMINI_API_KEY) return;
  const companies = await Company.find(reconciliationCursor ? { _id: { $gt: reconciliationCursor } } : {})
    .sort({ _id: 1 }).limit(50).select("_id").lean();
  for (const company of companies) await prepareCompanyTranslations(company._id);
  reconciliationCursor = companies.length === 50 ? companies.at(-1)._id : null;
}
