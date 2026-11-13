import ApiError from "./ApiError.js";

const annualize = (monthlyAmount) => monthlyAmount * 10;
const safeInteger = (value, name, allowed) => {
  const number = Number(value);
  if (!Number.isInteger(number) || !allowed.includes(number)) {
    throw new ApiError(400, `Choose a valid ${name}.`);
  }
  return number;
};

export const BILLING_CYCLES = ["monthly", "annual"];

export const RECRUITER_PRODUCTS = Object.freeze({
  jobPlans: [
    { key: "starter", name: "Starter", monthlyAmount: 100000 },
    { key: "growth", name: "Growth", monthlyAmount: 300000 },
    { key: "professional", name: "Professional", monthlyAmount: 350000, annualAmount: 3000000 },
  ],
  customJob: {
    jobCredits: [1, 3, 5, 10, 20, 50],
    featuredCredits: [0, 1, 3, 5, 10, 20],
    durationDays: [15, 30, 45, 60, 90],
    customQuestions: [0, 3, 5, 8, 15],
  },
  resumeDatabase: {
    searches: [100, 500, 1000, 5000],
    unlocks: [25, 100, 200, 1000],
  },
  aiHiring: {
    credits: [100, 1000, 5000, 20000],
  },
});

const searchPrices = { 100: 100000, 500: 175000, 1000: 250000, 5000: 900000 };
const unlockPrices = { 25: 150000, 100: 200000, 200: 250000, 1000: 1000000 };
const aiPrices = { 100: 150000, 1000: 300000, 5000: 1000000, 20000: 3000000 };
const durationPrices = { 15: 0, 30: 10000, 45: 20000, 60: 30000, 90: 50000 };
const questionPrices = { 0: 0, 3: 10000, 5: 15000, 8: 25000, 15: 40000 };

const normalizeCycle = (value) => {
  const cycle = String(value || "monthly").trim().toLowerCase();
  if (!BILLING_CYCLES.includes(cycle)) throw new ApiError(400, "Choose monthly or annual billing.");
  return cycle;
};

const withAnnualValue = (value, cycle) => cycle === "annual" ? value * 12 : value;
const withAnnualPrice = (value, cycle) => cycle === "annual" ? annualize(value) : value;

export const quoteRecruiterCart = (rawItems = []) => {
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 4) {
    throw new ApiError(400, "Your cart must contain between 1 and 4 items.");
  }

  const seenTypes = new Set();
  const items = rawItems.map((rawItem) => {
    const type = String(rawItem?.type || "").trim().toLowerCase();
    const cycle = normalizeCycle(rawItem?.billingCycle);
    if (seenTypes.has(type)) throw new ApiError(400, "Choose only one item from each product category.");
    seenTypes.add(type);

    if (type === "job_plan") {
      const planKey = String(rawItem.planKey || "").trim().toLowerCase();
      const plan = RECRUITER_PRODUCTS.jobPlans.find((item) => item.key === planKey);
      if (!plan) throw new ApiError(400, "Choose a valid job listing plan.");
      const amount = cycle === "annual" ? (plan.annualAmount || annualize(plan.monthlyAmount)) : plan.monthlyAmount;
      return { type, billingCycle: cycle, planKey, name: `${plan.name} job plan`, amount };
    }

    if (type === "custom_job") {
      const jobCredits = safeInteger(rawItem.jobCredits, "job credit quantity", RECRUITER_PRODUCTS.customJob.jobCredits);
      const featuredCredits = safeInteger(rawItem.featuredCredits, "featured credit quantity", RECRUITER_PRODUCTS.customJob.featuredCredits);
      const durationDays = safeInteger(rawItem.durationDays, "listing duration", RECRUITER_PRODUCTS.customJob.durationDays);
      const customQuestions = safeInteger(rawItem.customQuestions, "custom-question allowance", RECRUITER_PRODUCTS.customJob.customQuestions);
      const monthlyAmount = jobCredits * (50000 + durationPrices[durationDays] + questionPrices[customQuestions]) + featuredCredits * 30000;
      return { type, billingCycle: cycle, name: "Custom job listing credits", amount: withAnnualPrice(monthlyAmount, cycle), entitlements: { jobCredits: withAnnualValue(jobCredits, cycle), featuredCredits: withAnnualValue(featuredCredits, cycle), durationDays, customQuestions } };
    }

    if (type === "resume_addon") {
      const searches = safeInteger(rawItem.searches, "resume search quantity", RECRUITER_PRODUCTS.resumeDatabase.searches);
      const unlocks = safeInteger(rawItem.unlocks, "candidate unlock quantity", RECRUITER_PRODUCTS.resumeDatabase.unlocks);
      return { type, billingCycle: cycle, name: "Resume Database Access", amount: withAnnualPrice(searchPrices[searches] + unlockPrices[unlocks], cycle), entitlements: { searches: withAnnualValue(searches, cycle), unlocks: withAnnualValue(unlocks, cycle) } };
    }

    if (type === "ai_addon") {
      const credits = safeInteger(rawItem.credits, "automated match credit quantity", RECRUITER_PRODUCTS.aiHiring.credits);
      return { type, billingCycle: cycle, name: "Automated Matching Add-on", amount: withAnnualPrice(aiPrices[credits], cycle), entitlements: { credits: withAnnualValue(credits, cycle) }, scoringMethod: "deterministic_rules_v1" };
    }

    throw new ApiError(400, "Choose a valid billing product.");
  });

  return {
    items,
    amount: items.reduce((total, item) => total + item.amount, 0),
    currency: "inr",
  };
};

export const getPublicRecruiterCatalog = () => ({
  billingCycles: BILLING_CYCLES,
  products: RECRUITER_PRODUCTS,
  annualSavingsMonths: 2,
  pricing: {
    jobCredit: 50000,
    featuredCredit: 30000,
    duration: durationPrices,
    customQuestions: questionPrices,
    resumeSearches: searchPrices,
    candidateUnlocks: unlockPrices,
    aiCredits: aiPrices,
  },
});
