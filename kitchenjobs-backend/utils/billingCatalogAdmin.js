import ApiError from "./ApiError.js";
import RecruiterBillingConfig from "../models/RecruiterBillingConfig.js";

export const BILLING_CYCLES = ["monthly", "annual"];
export const TALENT_POOL_PURCHASES_ENABLED = false;

const DEFAULT_CATALOG = {
  billingCycles: BILLING_CYCLES,
  annualSavingsMonths: 2,
  addonOffers: {
    customJob: { enabled: false, label: "Limited-time offer", monthlyDiscountPercent: 0, annualDiscountPercent: 0, startsAt: null, endsAt: null },
    resumeDatabase: { enabled: false, label: "Limited-time offer", monthlyDiscountPercent: 0, annualDiscountPercent: 0, startsAt: null, endsAt: null },
    aiHiring: { enabled: false, label: "Limited-time offer", monthlyDiscountPercent: 0, annualDiscountPercent: 0, startsAt: null, endsAt: null },
  },
  availability: { customJob: true, customJobMonthly: true, customJobAnnual: true, resumeDatabase: false, resumeDatabaseMonthly: false, resumeDatabaseAnnual: false, aiHiring: true, aiHiringMonthly: true, aiHiringAnnual: true },
  products: {
    jobPlans: [
      { key: "starter", name: "Starter", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 100000, annualAmount: 1000000, entitlements: { jobCredits: 5, activeJobLimit: 5, featuredCredits: 1, resumeSearches: 100, candidateUnlocks: 25, interviewCredits: 3, aiCredits: 0, endorsementCredits: 0, durationDays: 30, customQuestions: 3, analyticsLevel: "basic" } },
      { key: "growth", name: "Growth", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 300000, annualAmount: 3000000, entitlements: { jobCredits: 20, activeJobLimit: 20, featuredCredits: 5, resumeSearches: 1000, candidateUnlocks: 200, interviewCredits: 10, aiCredits: 1000, endorsementCredits: 5, durationDays: 45, customQuestions: 5, analyticsLevel: "advanced" } },
      { key: "professional", name: "Professional", enabled: true, monthlyEnabled: true, annualEnabled: true, monthlyAmount: 350000, annualAmount: 3000000, entitlements: { jobCredits: 50, activeJobLimit: 50, featuredCredits: 999999, resumeSearches: 999999, candidateUnlocks: 999999, interviewCredits: 999999, aiCredits: 999999, endorsementCredits: 20, durationDays: 365, customQuestions: 8, analyticsLevel: "advanced" } },
    ],
    customJob: { jobCredits: [1, 3, 5, 10, 20, 50], featuredCredits: [0, 1, 3, 5, 10, 20], durationDays: [15, 30, 45, 60, 90], customQuestions: [0, 3, 5, 8, 15] },
    resumeDatabase: { searches: [100, 500, 1000, 5000], unlocks: [25, 100, 200, 1000] },
    aiHiring: { credits: [100, 1000, 5000, 20000] },
  },
  pricing: {
    jobCredit: 50000,
    featuredCredit: 30000,
    duration: { 15: 0, 30: 10000, 45: 20000, 60: 30000, 90: 50000 },
    customQuestions: { 0: 0, 3: 10000, 5: 15000, 8: 25000, 15: 40000 },
    resumeSearches: { 100: 100000, 500: 175000, 1000: 250000, 5000: 900000 },
    candidateUnlocks: { 25: 150000, 100: 200000, 200: 250000, 1000: 1000000 },
    aiCredits: { 100: 150000, 1000: 300000, 5000: 1000000, 20000: 3000000 },
  },
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const money = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100000000 ? number : fallback;
};
const assertCleanPrice = (value, label) => {
  if (Number(value) > 0 && Number(value) % 5000 !== 0) {
    throw new ApiError(400, `${label} must be entered in ₹50 increments so GST totals stay clear.`);
  }
};
const integerList = (value, fallback, { allowZero = false, max = 1000000 } = {}) => {
  if (!Array.isArray(value)) return fallback;
  const values = [...new Set(value.map(Number).filter((item) => Number.isInteger(item) && item <= max && (allowZero ? item >= 0 : item > 0)))].sort((a, b) => a - b).slice(0, 12);
  return values.length ? values : fallback;
};
const priceMap = (values, supplied, fallback) => Object.fromEntries(values.map((value) => [value, money(supplied?.[value], fallback?.[value] ?? 0)]));
const dateValue = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};
const normalizeOffer = (offer = {}, plan) => ({
  enabled: offer.enabled === true,
  label: String(offer.label || "Limited-time offer").trim().slice(0, 60),
  monthlyAmount: money(offer.monthlyAmount, plan.monthlyAmount),
  annualAmount: money(offer.annualAmount, plan.annualAmount),
  startsAt: dateValue(offer.startsAt),
  endsAt: dateValue(offer.endsAt),
  campaignKey: String(offer.campaignKey || `recruiter-${plan.key}`).trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 60),
  conditions: {
    audience: offer.conditions?.audience === "new_customers" ? "new_customers" : "all",
    minimumAmount: money(offer.conditions?.minimumAmount, 0),
    maxRedemptions: Math.max(0, Math.min(50000, Math.floor(Number(offer.conditions?.maxRedemptions || 0)))),
    perUserLimit: Math.max(0, Math.min(100, Math.floor(Number(offer.conditions?.perUserLimit ?? 0)))),
  },
});
export const applyRecruiterOffer = (plan, cycle, now = new Date(), eligible = true) => {
  const originalAmount = cycle === "annual" ? plan.annualAmount : plan.monthlyAmount;
  const offeredAmount = cycle === "annual" ? plan.offer?.annualAmount : plan.offer?.monthlyAmount;
  const starts = plan.offer?.startsAt ? new Date(plan.offer.startsAt) : null;
  const ends = plan.offer?.endsAt ? new Date(plan.offer.endsAt) : null;
  const active = eligible && plan.offer?.enabled === true && (!starts || starts <= now) && (!ends || ends >= now)
    && Number(offeredAmount) >= 0 && Number(offeredAmount) < originalAmount;
  return { originalAmount, amount: active ? Number(offeredAmount) : originalAmount, offerApplied: active, offerLabel: active ? plan.offer.label : "", offerKey: active ? plan.offer.campaignKey : "" };
};
const validateOffer = (plan) => {
  const offer = plan.offer;
  if (!offer?.enabled) return;
  const starts = offer.startsAt ? new Date(offer.startsAt) : null;
  const ends = offer.endsAt ? new Date(offer.endsAt) : null;
  if (starts && ends && starts >= ends) throw new ApiError(400, `${plan.name} offer must end after it starts.`);
  const monthlyDiscount = Number(offer.monthlyAmount) > 0 && Number(offer.monthlyAmount) < Number(plan.monthlyAmount);
  const annualDiscount = Number(offer.annualAmount) > 0 && Number(offer.annualAmount) < Number(plan.annualAmount);
  if (!monthlyDiscount && !annualDiscount) throw new ApiError(400, `${plan.name} offer needs at least one price below the regular price.`);
};
const normalizeAddonOffer = (offer = {}, fallback = {}) => ({
  enabled: offer.enabled === true,
  label: String(offer.label || fallback.label || "Limited-time offer").trim().slice(0, 60),
  monthlyDiscountPercent: Math.max(0, Math.min(95, Number(offer.monthlyDiscountPercent) || 0)),
  annualDiscountPercent: Math.max(0, Math.min(95, Number(offer.annualDiscountPercent) || 0)),
  startsAt: dateValue(offer.startsAt),
  endsAt: dateValue(offer.endsAt),
});
export const applyRecruiterAddonOffer = (offer, cycle, originalAmount, now = new Date()) => {
  const starts = offer?.startsAt ? new Date(offer.startsAt) : null;
  const ends = offer?.endsAt ? new Date(offer.endsAt) : null;
  const discountPercent = cycle === "annual" ? Number(offer?.annualDiscountPercent || 0) : Number(offer?.monthlyDiscountPercent || 0);
  const active = offer?.enabled === true && discountPercent > 0 && discountPercent <= 95
    && (!starts || starts <= now) && (!ends || ends >= now);
  const amount = active ? Math.round(Number(originalAmount) * (100 - discountPercent) / 100) : Number(originalAmount);
  return {
    originalAmount: Number(originalAmount),
    amount,
    offerApplied: active && amount < Number(originalAmount),
    offerLabel: active ? offer.label : "",
    offerKey: active ? `recruiter-addon-${cycle}-${discountPercent}` : "",
    discountPercent: active ? discountPercent : 0,
  };
};
const validateAddonOffer = (offer, label) => {
  if (!offer?.enabled) return;
  const starts = offer.startsAt ? new Date(offer.startsAt) : null;
  const ends = offer.endsAt ? new Date(offer.endsAt) : null;
  if (starts && ends && starts >= ends) throw new ApiError(400, `${label} offer must end after it starts.`);
  if (Number(offer.monthlyDiscountPercent) <= 0 && Number(offer.annualDiscountPercent) <= 0) {
    throw new ApiError(400, `${label} offer needs a monthly or annual discount.`);
  }
};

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
      offer: normalizeOffer(supplied.offer, plan),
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
    addonOffers: {
      customJob: normalizeAddonOffer(source.addonOffers?.customJob, defaults.addonOffers.customJob),
      resumeDatabase: normalizeAddonOffer(source.addonOffers?.resumeDatabase, defaults.addonOffers.resumeDatabase),
      aiHiring: normalizeAddonOffer(source.addonOffers?.aiHiring, defaults.addonOffers.aiHiring),
    },
    availability: {
      customJob: source.availability?.customJob !== false,
      customJobMonthly: source.availability?.customJobMonthly !== false,
      customJobAnnual: source.availability?.customJobAnnual !== false,
      resumeDatabase: TALENT_POOL_PURCHASES_ENABLED && source.availability?.resumeDatabase !== false,
      resumeDatabaseMonthly: TALENT_POOL_PURCHASES_ENABLED && source.availability?.resumeDatabaseMonthly !== false,
      resumeDatabaseAnnual: TALENT_POOL_PURCHASES_ENABLED && source.availability?.resumeDatabaseAnnual !== false,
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
      // Candidate discovery is included with database access. Commercial usage is
      // charged only when a recruiter unlocks a profile, never for search or paging.
      resumeSearches: Object.fromEntries(
        resumeDatabase.searches.map((value) => [value, 0])
      ),
      candidateUnlocks: priceMap(resumeDatabase.unlocks, pricing.candidateUnlocks, defaults.pricing.candidateUnlocks),
      aiCredits: priceMap(aiHiring.credits, pricing.aiCredits, defaults.pricing.aiCredits),
    },
  };
};

export const getDefaultRecruiterBillingCatalog = () => normalizeRecruiterBillingCatalog(DEFAULT_CATALOG);
export const loadRecruiterBillingCatalog = async ({ session } = {}) => {
  const query = RecruiterBillingConfig.findOne({ key: "recruiter" });
  if (session) query.session(session);
  const document = await query.lean();
  return { ...normalizeRecruiterBillingCatalog(document?.catalog || DEFAULT_CATALOG), revision: document?.revision || 1 };
};
export const saveRecruiterBillingCatalog = async (catalog, updatedBy, { session } = {}) => {
  const normalized = normalizeRecruiterBillingCatalog(catalog);
  normalized.products.jobPlans.forEach(validateOffer);
  normalized.products.jobPlans.forEach((plan) => {
    assertCleanPrice(plan.monthlyAmount, `${plan.name} monthly price`);
    assertCleanPrice(plan.annualAmount, `${plan.name} annual price`);
    assertCleanPrice(plan.offer?.monthlyAmount, `${plan.name} monthly offer price`);
    assertCleanPrice(plan.offer?.annualAmount, `${plan.name} annual offer price`);
  });
  for (const [key, value] of Object.entries(normalized.pricing)) {
    if (value && typeof value === "object") {
      Object.entries(value).forEach(([nestedKey, amount]) => assertCleanPrice(amount, `${key} ${nestedKey} price`));
    } else {
      assertCleanPrice(value, `${key} price`);
    }
  }
  validateAddonOffer(normalized.addonOffers.customJob, "Custom job");
  validateAddonOffer(normalized.addonOffers.resumeDatabase, "Resume database");
  validateAddonOffer(normalized.addonOffers.aiHiring, "Automated matching");
  const expectedRevision = Number(catalog?.revision || 1);
  const existingQuery = RecruiterBillingConfig.findOne({ key: "recruiter" });
  if (session) existingQuery.session(session);
  const existing = await existingQuery.lean();
  if (existing && Number(existing.revision || 1) !== expectedRevision) throw new ApiError(409, "Recruiter pricing changed in another admin session. Reload before saving.");
  const saved = await RecruiterBillingConfig.findOneAndUpdate(
    existing ? { key: "recruiter", revision: expectedRevision } : { key: "recruiter" },
    existing
      ? { $set: { catalog: normalized, updatedBy }, $inc: { revision: 1 } }
      : { $set: { catalog: normalized, updatedBy, revision: 1 } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, ...(session ? { session } : {}) }
  );
  return { ...normalized, revision: saved.revision };
};

export const getRecruiterCatalogForDisplay = (catalog) => {
  const normalized = normalizeRecruiterBillingCatalog(catalog);
  const addonOfferPricing = Object.fromEntries(
    Object.entries(normalized.addonOffers).map(([key, offer]) => [
      key,
      {
        monthly: applyRecruiterAddonOffer(offer, "monthly", 10000),
        annual: applyRecruiterAddonOffer(offer, "annual", 10000),
      },
    ])
  );
  return {
    ...normalized,
    revision: catalog?.revision || 1,
    addonOfferPricing,
    products: {
      ...normalized.products,
      jobPlans: normalized.products.jobPlans.map((plan) => {
        const publiclyEligible = plan.offer?.conditions?.audience === "all"
          && !plan.offer?.conditions?.maxRedemptions
          && Number(plan.offer?.conditions?.perUserLimit || 0) === 0;
        return ({
        ...plan,
        monthlyPricing: applyRecruiterOffer(plan, "monthly", new Date(), publiclyEligible),
        annualPricing: applyRecruiterOffer(plan, "annual", new Date(), publiclyEligible),
        conditionalOffer: plan.offer?.enabled && !publiclyEligible,
      });
      }),
    },
  };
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

export const quoteRecruiterCart = (rawItems = [], suppliedCatalog, options = {}) => {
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
      const eligible = options.offerEligibilityByPlan?.[planKey] ?? true;
      const pricing = applyRecruiterOffer(plan, billingCycle, new Date(), eligible);
      return { type, billingCycle, planKey, name: `${plan.name} job plan`, ...pricing, entitlements };
    }
    if (type === "custom_job") {
      if (!catalog.availability.customJob || !(annual ? catalog.availability.customJobAnnual : catalog.availability.customJobMonthly)) throw new ApiError(400, "Custom job plans are not currently available for this billing cycle.");
      const jobCredits = safeChoice(raw.jobCredits, "job credit quantity", catalog.products.customJob.jobCredits);
      const featuredCredits = safeChoice(raw.featuredCredits, "featured credit quantity", catalog.products.customJob.featuredCredits);
      const durationDays = safeChoice(raw.durationDays, "listing duration", catalog.products.customJob.durationDays);
      const customQuestions = safeChoice(raw.customQuestions, "custom-question allowance", catalog.products.customJob.customQuestions);
      const base = jobCredits * (catalog.pricing.jobCredit + catalog.pricing.duration[durationDays] + catalog.pricing.customQuestions[customQuestions]) + featuredCredits * catalog.pricing.featuredCredit;
      const pricing = applyRecruiterAddonOffer(catalog.addonOffers.customJob, billingCycle, base * priceMultiplier);
      return { type, billingCycle, name: "Custom job listing credits", ...pricing, entitlements: { jobCredits: jobCredits * multiplier, featuredCredits: featuredCredits * multiplier, durationDays, customQuestions } };
    }
    if (type === "resume_addon") {
      if (!catalog.availability.resumeDatabase || !(annual ? catalog.availability.resumeDatabaseAnnual : catalog.availability.resumeDatabaseMonthly)) throw new ApiError(400, "Resume Database Access is not currently available for this billing cycle.");
      const searches = safeChoice(raw.searches, "resume search quantity", catalog.products.resumeDatabase.searches);
      const unlocks = safeChoice(raw.unlocks, "candidate unlock quantity", catalog.products.resumeDatabase.unlocks);
      const pricing = applyRecruiterAddonOffer(catalog.addonOffers.resumeDatabase, billingCycle, (catalog.pricing.resumeSearches[searches] + catalog.pricing.candidateUnlocks[unlocks]) * priceMultiplier);
      return { type, billingCycle, name: "Resume Database Access", ...pricing, entitlements: { searches: searches * multiplier, unlocks: unlocks * multiplier } };
    }
    if (type === "ai_addon") {
      if (!catalog.availability.aiHiring || !(annual ? catalog.availability.aiHiringAnnual : catalog.availability.aiHiringMonthly)) throw new ApiError(400, "Automated Matching Add-ons are not currently available for this billing cycle.");
      const credits = safeChoice(raw.credits, "automated match credit quantity", catalog.products.aiHiring.credits);
      const pricing = applyRecruiterAddonOffer(catalog.addonOffers.aiHiring, billingCycle, catalog.pricing.aiCredits[credits] * priceMultiplier);
      return { type, billingCycle, name: "Automated Matching Add-on", ...pricing, entitlements: { credits: credits * multiplier }, scoringMethod: "deterministic_rules_v1" };
    }
    throw new ApiError(400, "Choose a valid billing product.");
  });
  return { items, amount: items.reduce((sum, item) => sum + item.amount, 0), currency: "inr" };
};
