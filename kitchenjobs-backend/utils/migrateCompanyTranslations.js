import "../config/loadEnv.js";
import connectDB from "../config/connectDB.js";
import Company from "../models/Company.js";
import { prepareCompanyTranslations } from "../services/companyTranslations/service.js";
import { stopCompanyTranslationWorker } from "../services/companyTranslations/queues.js";

await connectDB();
const apply = process.argv.includes("--apply");
const total = await Company.countDocuments({});
console.log(`${apply ? "Queueing" : "Would queue"} translations for ${total} companies.`);
if (apply) {
  for await (const company of Company.find({}).select("_id").lean().cursor()) {
    await prepareCompanyTranslations(company._id);
  }
}
await stopCompanyTranslationWorker();
process.exit(0);
