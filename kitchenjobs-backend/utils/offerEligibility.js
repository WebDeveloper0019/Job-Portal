import CandidateTransaction from "../models/CandidateTransaction.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";

const paidStatuses = ["paid", "refund_requested", "refund_pending"];

export const evaluateOfferEligibility = async ({
  offer,
  userId,
  accountType,
  planKey,
  baseAmount,
}) => {
  if (!offer?.enabled) return false;
  const conditions = offer.conditions || {};
  if (Number(conditions.minimumAmount || 0) > Number(baseAmount || 0)) return false;
  const Model = accountType === "candidate" ? CandidateTransaction : RecruiterTransaction;
  const campaignKey = offer.campaignKey || `${accountType}-${planKey}`;
  const [customerPurchases, campaignRedemptions, userRedemptions] = await Promise.all([
    conditions.audience === "new_customers"
      ? Model.countDocuments({ user: userId, status: { $in: paidStatuses } })
      : 0,
    Number(conditions.maxRedemptions || 0) > 0
      ? Model.countDocuments({ status: { $in: paidStatuses }, "metadata.pricing.offerKey": campaignKey })
      : 0,
    Number(conditions.perUserLimit || 0) > 0
      ? Model.countDocuments({ user: userId, status: { $in: paidStatuses }, "metadata.pricing.offerKey": campaignKey })
      : 0,
  ]);
  if (conditions.audience === "new_customers" && customerPurchases > 0) return false;
  if (Number(conditions.maxRedemptions || 0) > 0 && campaignRedemptions >= Number(conditions.maxRedemptions)) return false;
  if (Number(conditions.perUserLimit || 0) > 0 && userRedemptions >= Number(conditions.perUserLimit)) return false;
  return true;
};
