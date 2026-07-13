import ApiError from "./ApiError.js";
import RecruiterBillingConfig from "../models/RecruiterBillingConfig.js";

export const BILLING_CYCLES = ["monthly", "annual"];

const DEFAULT_CATALOG = {
  billingCycles: BILLING_CYCLES,
  annualSavingsMonths: 2,
  availability: { customJob: true, customJobMonthly: true, customJobAnnual: true, resumeDatabase: true, resumeDatabaseMonthly: true, resumeDatabaseAnnual: true, aiHiring: true, aiHiringMonthly: true, aiHiringAnnual: true },
  products: {
    jobPlans: [
      { key: "starter", name: "Starter", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 99900, annualAmount: 999000, entitlements: { jobCredits: 5, activeJobLimit: 5, featuredCredits: 1, resumeSearches: 100, candidateUnlocks: 25, interviewCredits: 3, aiCredits: 0, endorsementCredits: 0, durationDays: 30, customQuestions: 3, analyticsLevel: "basic" } },
      { key: "growth", name: "Growth", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 299900, annualAmount: 2999000, entitlements: { jobCredits: 20, activeJobLimit: 20, featuredCredits: 5, resumeSearches: 1000, candidateUnlocks: 200, interviewCredits: 10, aiCredits: 1000, endorsementCredits: 5, durationDays: 45, customQuestions: 5, analyticsLevel: "advanced" } },
      { key: "professional", name: "Professional", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 349900, annualAmount: 2999900, entitlements: { jobCredits: 50, activeJobLimit: 50, featuredCredits: 999999, resumeSearches: 999999, candidateUnlocks: 999999, interviewCredits: 999999, aiCredits: 999999, endorsementCredits: 20, durationDays: 365, customQuestions: 8, analyticsLevel: "advanced" } },
    ],
    customJob: { jobCredits: [1, 3, 5, 10, 20, 50], featuredCredits: [0, 1, 3, 5, 10, 20], durationDays: [15, 30, 45, 60, 90], customQuestions: [0, 3, 5, 8, 15] },
    resumeDatabase: { searches: [100, 500, 1000, 5000], unlocks: [25, 100, 200, 1000] },
    aiHiring: { credits: [100, 1000, 5000, 20000] },
  },
  pricing: {
    jobCredit: 49900,
    featuredCredit: 29900,
    duration: { 15: 0, 30: 9900, 45: 19900, 60: 29900, 90: 49900 },
    customQuestions: { 0: 0, 3: 9900, 5: 14900, 8: 24900, 15: 39900 },
    resumeSearches: { 100: 100000, 500: 174900, 1000: 249900, 5000: 899900 },
    candidateUnlocks: { 25: 150000, 100: 199900, 200: 250000, 1000: 999900 },
    aiCredits: { 100: 150000, 1000: 299900, 5000: 999900, 20000: 2999900 },
  },
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const money = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100000000 ? number : fallback;
};
const integerList = (value, fallback, { allowZero = false, max = 1000000 } = {}) => {
  if (!Array.isArray(value)) return fallback;
  const values = [...new Set(value.map(Number).filter((item) => Number.isInteger(item) && item <= max && (allowZero ? item >= 0 : item > 0)))].sort((a, b) => a - b).slice(0, 12);
  return values.length ? values : fallback;
};
const priceMap = (values, supplied, fallback) => Object.fromEntries(values.map((value) => [value, money(supplied?.[value], fallback?.[value] ?? 0)]));

export const normalizeRecruiterBillingCatalog = (input = {}) => {
  const defaults = clone(DEFAULT_CATALOG);
  const source = input && typeof input === "object" ? input : {};
  const products = source.products || {};
  const pricing = source.pricing || {};
  const plans = defaults.products.jobPlans.map((plan) => {
    const supplied = products.jobPlans?.find((item) => item?.key === plan.key) || {};
    const integerEntitlement = (field, max = 999999) => {
      const value = Number(supplied.entitlements?.[field]);
      return Number.isInteger(value) && value >= 0 && value <= max ? value : plan.entitlements[field];
    };
    return {
      ...plan,
      enabled: supplied.enabled !== false,
      monthlyEnabled: supplied.monthlyEnabled !== false,
      annualEnabled: supplied.annualEnabled !== false,
      monthlyAmount: money(supplied.monthlyAmount, plan.monthlyAmount),
      annualAmount: money(supplied.annualAmount, plan.annualAmount),
      entitlements: {
        jobCredits: integerEntitlement("jobCredits"), activeJobLimit: integerEntitlement("activeJobLimit"), featuredCredits: integerEntitlement("featuredCredits"),
        resumeSearches: integerEntitlement("resumeSearches"), candidateUnlocks: integerEntitlement("candidateUnlocks"), interviewCredits: integerEntitlement("interviewCredits"),
        aiCredits: integerEntitlement("aiCredits"), endorsementCredits: integerEntitlement("endorsementCredits"), durationDays: integerEntitlement("durationDays", 365),
        customQuestions: integerEntitlement("customQuestions", 15), analyticsLevel: ["basic", "advanced", "enterprise"].includes(supplied.entitlements?.analyticsLevel) ? supplied.entitlements.analyticsLevel : plan.entitlements.analyticsLevel,
      },
    };
  });
  const customJob = {
    jobCredits: integerList(products.customJob?.jobCredits, defaults.products.customJob.jobCredits),
    featuredCredits: integerList(products.customJob?.featuredCredits, defaults.products.customJob.featuredCredits, { allowZero: true }),
    durationDays: integerList(products.customJob?.durationDays, defaults.products.customJob.durationDays, { max: 365 }),
    customQuestions: integerList(products.customJob?.customQuestions, defaults.products.customJob.customQuestions, { allowZero: true, max: 15 }),
  };
  const resumeDatabase = {
    searches: integerList(products.resumeDatabase?.searches, defaults.products.resumeDatabase.searches),
    unlocks: integerList(products.resumeDatabase?.unlocks, defaults.products.resumeDatabase.unlocks),
  };
  const aiHiring = { credits: integerList(products.aiHiring?.credits, defaults.products.aiHiring.credits) };
  return {
    billingCycles: BILLING_CYCLES,
    annualSavingsMonths: 2,
    availability: {
      customJob: source.availability?.customJob !== false,
      customJobMonthly: source.availability?.customJobMonthly !== false,
      customJobAnnual: source.availability?.customJobAnnual !== false,
      resumeDatabase: source.availability?.resumeDatabase !== false,
      resumeDatabaseMonthly: source.availability?.resumeDatabaseMonthly !== false,
      resumeDatabaseAnnual: source.availability?.resumeDatabaseAnnual !== false,
      aiHiring: source.availability?.aiHiring !== false,
      aiHiringMonthly: source.availability?.aiHiringMonthly !== false,
      aiHiringAnnual: source.availability?.aiHiringAnnual !== false,
    },
    products: { jobPlans: plans, customJob, resumeDatabase, aiHiring },
    pricing: {
      jobCredit: money(pricing.jobCredit, defaults.pricing.jobCredit),
      featuredCredit: money(pricing.featuredCredit, defaults.pricing.featuredCredit),
      duration: priceMap(customJob.durationDays, pricing.duration, defaults.pricing.duration),
      customQuestions: priceMap(customJob.customQuestions, pricing.customQuestions, defaults.pricing.customQuestions),
      resumeSearches: priceMap(resumeDatabase.searches, pricing.resumeSearches, defaults.pricing.resumeSearches),
      candidateUnlocks: priceMap(resumeDatabase.unlocks, pricing.candidateUnlocks, defaults.pricing.candidateUnlocks),
      aiCredits: priceMap(aiHiring.credits, pricing.aiCredits, defaults.pricing.aiCredits),
    },
  };
};

export const getDefaultRecruiterBillingCatalog = () => normalizeRecruiterBillingCatalog(DEFAULT_CATALOG);
export const loadRecruiterBillingCatalog = async () => {
  const document = await RecruiterBillingConfig.findOne({ key: "recruiter" }).lean();
  return normalizeRecruiterBillingCatalog(document?.catalog || DEFAULT_CATALOG);
};
export const saveRecruiterBillingCatalog = async (catalog, updatedBy) => {
  const normalized = normalizeRecruiterBillingCatalog(catalog);
  await RecruiterBillingConfig.findOneAndUpdate(
    { key: "recruiter" },
    { $set: { catalog: normalized, updatedBy } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return normalized;
};

const safeChoice = (value, name, allowed) => {
  const number = Number(value);
  if (!Number.isInteger(number) || !allowed.includes(number)) throw new ApiError(400, `Choose a valid ${name}.`);
  return number;
};
const cycleFor = (value) => {
  const cycle = String(value || "monthly").toLowerCase();
  if (!BILLING_CYCLES.includes(cycle)) throw new ApiError(400, "Choose monthly or annual billing.");
  return cycle;
};

export const quoteRecruiterCart = (rawItems = [], suppliedCatalog) => {
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 4) throw new ApiError(400, "Your cart must contain between 1 and 4 items.");
  const catalog = normalizeRecruiterBillingCatalog(suppliedCatalog || DEFAULT_CATALOG);
  const seen = new Set();
  const items = rawItems.map((raw) => {
    const type = String(raw?.type || "").toLowerCase();
    const billingCycle = cycleFor(raw?.billingCycle);
    if (seen.has(type)) throw new ApiError(400, "Choose only one item from each product category.");
    seen.add(type);
    const annual = billingCycle === "annual";
    const multiplier = annual ? 12 : 1;
    const priceMultiplier = annual ? 10 : 1;
    if (type === "job_plan") {
      const planKey = String(raw.planKey || "").toLowerCase();
      const plan = catalog.products.jobPlans.find((entry) => entry.key === planKey);
      if (!plan?.enabled || (annual ? !plan.annualEnabled : !plan.monthlyEnabled)) throw new ApiError(400, "This job listing plan is not currently available.");
      const entitlements = { ...plan.entitlements };
      if (annual) {
        ["jobCredits", "featuredCredits", "resumeSearches", "candidateUnlocks", "interviewCredits", "aiCredits", "endorsementCredits"].forEach((field) => {
          entitlements[field] = entitlements[field] >= 999999 ? 999999 : entitlements[field] * 12;
        });
      }
      return { type, billingCycle, planKey, name: `${plan.name} job plan`, amount: annual ? plan.annualAmount : plan.monthlyAmount, entitlements };
    }
    if (type === "custom_job") {
      if (!catalog.availability.customJob || !(annual ? catalog.availability.customJobAnnual : catalog.availability.customJobMonthly)) throw new ApiError(400, "Custom job plans are not currently available for this billing cycle.");
      const jobCredits = safeChoice(raw.jobCredits, "job credit quantity", catalog.products.customJob.jobCredits);
      const featuredCredits = safeChoice(raw.featuredCredits, "featured credit quantity", catalog.products.customJob.featuredCredits);
      const durationDays = safeChoice(raw.durationDays, "listing duration", catalog.products.customJob.durationDays);
      const customQuestions = safeChoice(raw.customQuestions, "custom-question allowance", catalog.products.customJob.customQuestions);
      const base = jobCredits * (catalog.pricing.jobCredit + catalog.pricing.duration[durationDays] + catalog.pricing.customQuestions[customQuestions]) + featuredCredits * catalog.pricing.featuredCredit;
      return { type, billingCycle, name: "Custom job listing credits", amount: base * priceMultiplier, entitlements: { jobCredits: jobCredits * multiplier, featuredCredits: featuredCredits * multiplier, durationDays, customQuestions } };
    }
    if (type === "resume_addon") {
      if (!catalog.availability.resumeDatabase || !(annual ? catalog.availability.resumeDatabaseAnnual : catalog.availability.resumeDatabaseMonthly)) throw new ApiError(400, "Resume Database Access is not currently available for this billing cycle.");
      const searches = safeChoice(raw.searches, "resume search quantity", catalog.products.resumeDatabase.searches);
      const unlocks = safeChoice(raw.unlocks, "candidate unlock quantity", catalog.products.resumeDatabase.unlocks);
      return { type, billingCycle, name: "Resume Database Access", amount: (catalog.pricing.resumeSearches[searches] + catalog.pricing.candidateUnlocks[unlocks]) * priceMultiplier, entitlements: { searches: searches * multiplier, unlocks: unlocks * multiplier } };
    }
    if (type === "ai_addon") {
      if (!catalog.availability.aiHiring || !(annual ? catalog.availability.aiHiringAnnual : catalog.availability.aiHiringMonthly)) throw new ApiError(400, "AI Hiring Add-ons are not currently available for this billing cycle.");
      const credits = safeChoice(raw.credits, "AI credit quantity", catalog.products.aiHiring.credits);
      return { type, billingCycle, name: "AI Hiring Add-on", amount: catalog.pricing.aiCredits[credits] * priceMultiplier, entitlements: { credits: credits * multiplier } };
    }
    throw new ApiError(400, "Choose a valid billing product.");
  });
  return { items, amount: items.reduce((sum, item) => sum + item.amount, 0), currency: "inr" };
};
