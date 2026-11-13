import CandidateBillingConfig from "../models/CandidateBillingConfig.js";
import { CANDIDATE_PLAN_CATALOG } from "./candidatePlans.js";
import ApiError from "./ApiError.js";

const money = (value, fallback) => {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100000000 ? number : fallback;
};
const assertCleanPrice = (value, label) => {
  if (Number(value) > 0 && Number(value) % 5000 !== 0) {
    throw new ApiError(400, `${label} must be entered in ₹50 increments so GST totals stay clear.`);
  }
};

const dateValue = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};

const normalizeOffer = (offer = {}, plan) => ({
  enabled: offer.enabled === true,
  label: String(offer.label || "Limited-time offer").trim().slice(0, 60),
  monthlyAmount: money(offer.monthlyAmount, plan.monthlyAmount),
  yearlyAmount: money(offer.yearlyAmount, plan.yearlyAmount),
  startsAt: dateValue(offer.startsAt),
  endsAt: dateValue(offer.endsAt),
  campaignKey: String(offer.campaignKey || `candidate-${plan.key}`).trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 60),
  conditions: {
    audience: offer.conditions?.audience === "new_customers" ? "new_customers" : "all",
    minimumAmount: money(offer.conditions?.minimumAmount, 0),
    maxRedemptions: Math.max(0, Math.min(50000, Math.floor(Number(offer.conditions?.maxRedemptions || 0)))),
    perUserLimit: Math.max(0, Math.min(100, Math.floor(Number(offer.conditions?.perUserLimit ?? 0)))),
  },
});

export const normalizeCandidateBillingCatalog = (input = {}) => ({
  plans: Object.values(CANDIDATE_PLAN_CATALOG).map((plan) => {
    const supplied = input?.plans?.find((item) => item?.key === plan.key) || {};
    return {
      ...plan,
      monthlyAmount: money(supplied.monthlyAmount, plan.monthlyAmount),
      yearlyAmount: money(supplied.yearlyAmount, plan.yearlyAmount),
      offer: normalizeOffer(supplied.offer, plan),
    };
  }),
});

export const applyCandidateOffer = (plan, cycle, now = new Date(), eligible = true) => {
  const originalAmount = cycle === "yearly" ? plan.yearlyAmount : plan.monthlyAmount;
  const offeredAmount = cycle === "yearly" ? plan.offer?.yearlyAmount : plan.offer?.monthlyAmount;
  const starts = plan.offer?.startsAt ? new Date(plan.offer.startsAt) : null;
  const ends = plan.offer?.endsAt ? new Date(plan.offer.endsAt) : null;
  const active = eligible && plan.offer?.enabled === true
    && (!starts || starts <= now)
    && (!ends || ends >= now)
    && Number(offeredAmount) >= 0
    && Number(offeredAmount) < originalAmount;
  return {
    ...plan,
    originalAmount,
    amount: active ? Number(offeredAmount) : originalAmount,
    offerApplied: active,
    offerLabel: active ? plan.offer.label : "",
    offerKey: active ? plan.offer.campaignKey : "",
  };
};

export const loadCandidateBillingCatalog = async ({ session } = {}) => {
  const query = CandidateBillingConfig.findOne({ key: "candidate" });
  if (session) query.session(session);
  const document = await query.lean();
  return { ...normalizeCandidateBillingCatalog(document?.catalog), revision: document?.revision || 1 };
};

export const saveCandidateBillingCatalog = async (catalog, updatedBy, { session } = {}) => {
  const normalized = normalizeCandidateBillingCatalog(catalog);
  normalized.plans.forEach((plan) => {
    assertCleanPrice(plan.monthlyAmount, `${plan.name} monthly price`);
    assertCleanPrice(plan.yearlyAmount, `${plan.name} yearly price`);
    assertCleanPrice(plan.offer?.monthlyAmount, `${plan.name} monthly offer price`);
    assertCleanPrice(plan.offer?.yearlyAmount, `${plan.name} yearly offer price`);
  });
  normalized.plans.filter((plan) => plan.key !== "free" && plan.offer?.enabled).forEach((plan) => {
    const starts = plan.offer.startsAt ? new Date(plan.offer.startsAt) : null;
    const ends = plan.offer.endsAt ? new Date(plan.offer.endsAt) : null;
    if (starts && ends && starts >= ends) throw new ApiError(400, `${plan.name} offer must end after it starts.`);
    const monthly = Number(plan.offer.monthlyAmount) > 0 && Number(plan.offer.monthlyAmount) < Number(plan.monthlyAmount);
    const yearly = Number(plan.offer.yearlyAmount) > 0 && Number(plan.offer.yearlyAmount) < Number(plan.yearlyAmount);
    if (!monthly && !yearly) throw new ApiError(400, `${plan.name} offer needs at least one price below the regular price.`);
  });
  const expectedRevision = Number(catalog?.revision || 1);
  const existingQuery = CandidateBillingConfig.findOne({ key: "candidate" });
  if (session) existingQuery.session(session);
  const existing = await existingQuery.lean();
  if (existing && Number(existing.revision || 1) !== expectedRevision) throw new ApiError(409, "Candidate pricing changed in another admin session. Reload before saving.");
  const saved = await CandidateBillingConfig.findOneAndUpdate(
    existing ? { key: "candidate", revision: expectedRevision } : { key: "candidate" },
    existing
      ? { $set: { catalog: normalized, updatedBy }, $inc: { revision: 1 } }
      : { $set: { catalog: normalized, updatedBy, revision: 1 } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, ...(session ? { session } : {}) }
  );
  return { ...normalized, revision: saved.revision };
};
