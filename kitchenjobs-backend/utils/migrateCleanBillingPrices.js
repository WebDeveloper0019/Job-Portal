import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import CandidateBillingConfig from "../models/CandidateBillingConfig.js";
import RecruiterBillingConfig from "../models/RecruiterBillingConfig.js";

const APPLY = String(process.env.APPLY_BILLING_PRICE_MIGRATION || "").toLowerCase() === "true";
const PRICE_STEP_PAISE = 5000; // ₹50 makes 18% GST and the payable total whole-rupee values.
const cleanPrice = (value) => {
  const amount = Math.max(0, Math.round(Number(value || 0)));
  return amount === 0 ? 0 : Math.ceil(amount / PRICE_STEP_PAISE) * PRICE_STEP_PAISE;
};

const changes = [];
const replacePrice = (owner, key, path) => {
  if (!owner || owner[key] === undefined) return;
  const before = Number(owner[key]);
  const after = cleanPrice(before);
  if (before !== after) {
    changes.push({ path, before, after });
    owner[key] = after;
  }
};

const migrateCandidate = (document) => {
  for (const plan of document?.catalog?.plans || []) {
    replacePrice(plan, "monthlyAmount", `candidate.plans.${plan.key}.monthlyAmount`);
    replacePrice(plan, "yearlyAmount", `candidate.plans.${plan.key}.yearlyAmount`);
    replacePrice(plan.offer, "monthlyAmount", `candidate.plans.${plan.key}.offer.monthlyAmount`);
    replacePrice(plan.offer, "yearlyAmount", `candidate.plans.${plan.key}.offer.yearlyAmount`);
  }
};

const migrateRecruiter = (document) => {
  for (const plan of document?.catalog?.products?.jobPlans || []) {
    replacePrice(plan, "monthlyAmount", `recruiter.jobPlans.${plan.key}.monthlyAmount`);
    replacePrice(plan, "annualAmount", `recruiter.jobPlans.${plan.key}.annualAmount`);
    replacePrice(plan.offer, "monthlyAmount", `recruiter.jobPlans.${plan.key}.offer.monthlyAmount`);
    replacePrice(plan.offer, "annualAmount", `recruiter.jobPlans.${plan.key}.offer.annualAmount`);
  }
  const pricing = document?.catalog?.pricing || {};
  for (const [key, value] of Object.entries(pricing)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const nestedKey of Object.keys(value)) {
        replacePrice(value, nestedKey, `recruiter.pricing.${key}.${nestedKey}`);
      }
    } else {
      replacePrice(pricing, key, `recruiter.pricing.${key}`);
    }
  }
};

await connectDB();
try {
  const [candidate, recruiter] = await Promise.all([
    CandidateBillingConfig.findOne({ key: "candidate" }),
    RecruiterBillingConfig.findOne({ key: "recruiter" }),
  ]);
  const beforeCandidateChanges = changes.length;
  migrateCandidate(candidate);
  const candidateChanged = changes.length > beforeCandidateChanges;
  const beforeRecruiterChanges = changes.length;
  migrateRecruiter(recruiter);
  const recruiterChanged = changes.length > beforeRecruiterChanges;

  if (!changes.length) {
    console.log("Billing catalog prices are already clean ₹50 increments. No changes needed.");
  } else {
    console.table(changes.map(({ path, before, after }) => ({ path, beforePaise: before, afterPaise: after })));
    if (APPLY) {
      if (candidate && candidateChanged) {
        candidate.markModified("catalog");
        candidate.revision = Number(candidate.revision || 1) + 1;
        await candidate.save();
      }
      if (recruiter && recruiterChanged) {
        recruiter.markModified("catalog");
        recruiter.revision = Number(recruiter.revision || 1) + 1;
        await recruiter.save();
      }
      console.log(`Applied ${changes.length} clean-price change(s). Historical transactions and invoices were not modified.`);
    } else {
      console.log("Dry run only. Set APPLY_BILLING_PRICE_MIGRATION=true to apply these catalog-only changes.");
    }
  }
} finally {
  await mongoose.connection.close();
}
