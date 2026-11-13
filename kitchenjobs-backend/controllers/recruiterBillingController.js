import crypto from "crypto";
import Recruiter from "../models/Recruiter.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import RecruiterOfferRecipient from "../models/RecruiterOfferRecipient.js";
import CompanyMembership from "../models/CompanyMembership.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  decryptCcavenueResponse,
  encryptCcavenueRequest,
  getCcavenueConfig,
  getCcavenueOrderStatus,
  validateCcavenueCheckoutPayload,
} from "../utils/ccavenue.js";
import {
  loadRecruiterBillingCatalog,
  quoteRecruiterCart,
  getRecruiterCatalogForDisplay,
} from "../utils/billingCatalogAdmin.js";
import {
  buildRecruiterPlanSnapshot,
  getRecruiterBillingPlan,
  normalizeRecruiterPlanKey,
} from "../utils/recruiterPlans.js";
import { buildTaxInvoice, getIndianStateCode, isInvoiceEligibleStatus } from "../utils/taxInvoice.js";
import { queueInvoiceDelivery } from "../utils/invoiceDelivery.js";
import { generateInvoicePdf } from "../utils/invoicePdf.js";
import { evaluateOfferEligibility } from "../utils/offerEligibility.js";
import { calculateExtendedExpiry, isPaidPlanDowngrade } from "../utils/billingLifecycle.js";
import { applySession, runMongoTransaction, sessionOptions } from "../utils/mongoTransaction.js";
import {
  redeemOfferReservation,
  offerRequiresReservation,
  releaseOfferReservation,
  reserveOfferRedemption,
} from "../utils/offerReservations.js";
import { membershipCan } from "../utils/companyWorkspace.js";
import { getRedeemableRecruiterCoupon } from "../utils/launchPromotion.js";
import { calculateExclusiveGst, loadBillingTaxSettings } from "../utils/billingTax.js";

const requireBillingPermission = async (recruiter, userId, permission) => {
  if (!recruiter?.company) return;
  const membership = await CompanyMembership.findOne({
    company: recruiter.company,
    user: userId,
    status: "active",
  }).select("role status");
  if (!membershipCan(membership, permission)) {
    throw new ApiError(
      403,
      permission === "billing:manage"
        ? "Your company role does not allow purchases or billing changes."
        : "Your company role does not allow viewing billing information."
    );
  }
};

const getClientUrl = () =>
  String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

const getServerUrl = () => {
  const configuredUrl = String(
    process.env.SERVER_URL ||
      process.env.API_BASE_URL ||
      process.env.BACKEND_URL ||
      "http://localhost:5000"
  ).replace(/\/+$/, "");

  let parsedUrl;
  try {
    parsedUrl = new URL(configuredUrl);
  } catch {
    throw new ApiError(503, "Payment callback URL is not configured correctly.");
  }

  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    (process.env.NODE_ENV === "production" && parsedUrl.protocol !== "https:")
  ) {
    throw new ApiError(503, "Payment callback URL is not configured correctly.");
  }

  return parsedUrl.origin;
};

const buildCcavenueReturnUrls = () => {
  const serverUrl = getServerUrl();
  const callbackUrl =
    process.env.CCAVENUE_RECRUITER_RETURN_URL ||
    `${serverUrl}/api/v1/recruiter/billing/ccavenue/return`;

  let parsedCallbackUrl;
  try {
    parsedCallbackUrl = new URL(callbackUrl);
  } catch {
    throw new ApiError(503, "Payment callback URL is not configured correctly.");
  }
  if (
    !["http:", "https:"].includes(parsedCallbackUrl.protocol) ||
    callbackUrl.length > 100 ||
    (process.env.NODE_ENV === "production" && parsedCallbackUrl.protocol !== "https:")
  ) {
    throw new ApiError(503, "Payment callback URL is not configured correctly.");
  }

  return {
    redirectUrl: callbackUrl,
    cancelUrl: callbackUrl,
  };
};

const createCcavenueOrderId = () =>
  `KJR${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

// CCAvenue's NodeJS kit requires a numeric transaction identifier.
const createCcavenueTid = () =>
  `${Date.now()}${crypto.randomInt(1000, 10000)}`;

const formatAmountInRupees = (amountInPaise) =>
  (Number(amountInPaise || 0) / 100).toFixed(2);

const sanitizeText = (value, maxLength = 500) =>
  String(value || "").trim().slice(0, maxLength);

const sanitizeCcavenueName = (value) =>
  sanitizeText(value, 60)
    .replace(/[^A-Za-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim() || "Recruiter";

const sanitizeCcavenuePhone = (value) =>
  String(value || "").replace(/\D+/g, "").slice(-20);

const sanitizeCcavenueEmail = (value) =>
  sanitizeText(value, 70).replace(/[^A-Za-z0-9@._+-]/g, "");

const getSafeCcavenueMetadata = (payload = {}) => ({
  orderStatus: sanitizeText(payload.order_status, 40),
  trackingId: sanitizeText(payload.tracking_id, 120),
  bankReference: sanitizeText(payload.bank_ref_no, 120),
  paymentMode: sanitizeText(payload.payment_mode, 80),
  cardName: sanitizeText(payload.card_name, 80),
  statusCode: sanitizeText(payload.status_code, 40),
  statusMessage: sanitizeText(
    payload.status_message || payload.failure_message,
    500
  ),
});

const buildInvoiceNumber = (transaction) => {
  const date = transaction.paidAt || transaction.createdAt || new Date();
  const year = new Date(date).getFullYear();
  const suffix = String(transaction.providerSessionId || transaction._id)
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(-8)
    .toUpperCase();

  return `INV-KJ-${year}-${suffix}`;
};

const isRefundWindowOpen = (transaction) => {
  if (!transaction?.paidAt) return false;
  const paidAt = new Date(transaction.paidAt).getTime();
  if (!Number.isFinite(paidAt)) return false;

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return Date.now() - paidAt <= sevenDaysMs;
};

const formatBillingTransaction = (transaction) => ({
  id: transaction._id,
  planKey: transaction.planKey,
  planName: transaction.planName,
  items: transaction.items || [],
  amount: transaction.amount,
  currency: transaction.currency,
  status: transaction.status,
  provider: transaction.provider,
  orderId: transaction.providerSessionId,
  paymentReference: transaction.providerPaymentIntentId || "",
  paidAt: transaction.paidAt,
  createdAt: transaction.createdAt,
  invoice: {
    number: transaction.invoice?.number || buildInvoiceNumber(transaction),
    generatedAt: transaction.invoice?.generatedAt || transaction.paidAt,
    sentAt: transaction.invoice?.sentAt,
  },
  refund: transaction.refund || {},
  pricing: transaction.metadata?.pricing || {},
  refundEligible: transaction.status === "paid" && transaction.provider !== "promotion" && transaction.amount > 0 && isRefundWindowOpen(transaction),
});

export const getRecruiterBillingCatalog = asyncHandler(async (_req, res) => {
  const [catalog, taxSettings] = await Promise.all([
    loadRecruiterBillingCatalog(),
    loadBillingTaxSettings(),
  ]);
  res.status(200).json({
    success: true,
    data: {
      ...getRecruiterCatalogForDisplay(catalog),
      tax: { mode: "exclusive", gstRate: taxSettings.gstRate },
    },
  });
});

const activateRecruiterPayment = async (transactionId, metadata = {}, session) => {
  const processingAt = new Date();
  const locked = await RecruiterTransaction.findOneAndUpdate(
    { _id: transactionId, $or: [{ status: { $in: ["created", "failed"] } }, { status: "processing", processingAt: { $lt: new Date(Date.now() - 5 * 60_000) } }] },
    { $set: { status: "processing", processingAt } },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (!locked) {
    return applySession(RecruiterTransaction.findById(transactionId), session);
  }

  const lockedItems = locked.items?.length
    ? locked.items
    : [{ type: "job_plan", planKey: normalizeRecruiterPlanKey(locked.planKey), billingCycle: "monthly" }];
  const userId = locked.user;
  const recruiterId = locked.recruiter;
  if (!userId || !recruiterId) throw new ApiError(400, "Payment transaction metadata is invalid.");

  const recruiterBefore = await applySession(
    Recruiter.findOne({ _id: recruiterId, user: userId }),
    session
  );
  if (!recruiterBefore) throw new ApiError(404, "Recruiter profile no longer exists.");
  const capturedPlan =
    locked.metadata?.purchase?.previousPlan ||
    recruiterBefore.plan?.toObject?.() ||
    recruiterBefore.plan ||
    {};
  const capturedPaidAt =
    locked.metadata?.activation?.paidAt || locked.paidAt || processingAt;

  // Capture the exact restoration snapshot before granting credits. On
  // standalone MongoDB this state machine is the compensation-safe fallback;
  // on replica sets the same writes are committed atomically in a transaction.
  let activation = await RecruiterTransaction.findOneAndUpdate(
    {
      _id: locked._id,
      status: "processing",
      "metadata.purchase.previousPlan": { $exists: false },
    },
    {
      $set: {
        "metadata.purchase.previousPlan": capturedPlan,
        "metadata.purchase.grantedItems": lockedItems,
        "metadata.activation.paidAt": capturedPaidAt,
      },
    },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (!activation) {
    activation = await applySession(
      RecruiterTransaction.findOne({ _id: locked._id, status: "processing" }),
      session
    );
  }
  if (!activation) {
    return applySession(RecruiterTransaction.findById(locked._id), session);
  }

  const previousPlan =
    activation.metadata?.purchase?.previousPlan || capturedPlan;
  const items =
    activation.metadata?.purchase?.grantedItems || lockedItems;
  const planItem = items.find((item) => item.type === "job_plan");
  const paidAt = new Date(
    activation.metadata?.activation?.paidAt || capturedPaidAt
  );
  if (activation.metadata?.pricing?.offerReservationRequired) {
    await redeemOfferReservation({
      accountType: "recruiter",
      campaignKey: activation.metadata.pricing.offerKey,
      reservationId: activation.metadata.pricing.offerReservationId,
      providerSessionId: activation.providerSessionId,
      session,
      now: paidAt,
    });
  }
  const additions = items.reduce((acc, item) => {
    if (item.type === "custom_job") {
      acc.availableJobCredits += Number(item.entitlements?.jobCredits || 0);
      acc.featuredJobCredits += Number(item.entitlements?.featuredCredits || 0);
      acc.activeJobLimit = Math.max(acc.activeJobLimit, Number(item.entitlements?.jobCredits || 0));
      acc.jobDurationDays = Math.max(acc.jobDurationDays, Number(item.entitlements?.durationDays || 0));
      acc.customQuestions = Math.max(acc.customQuestions, Number(item.entitlements?.customQuestions || 0));
    } else if (item.type === "resume_addon") {
      acc.resumeSearchCredits += Number(item.entitlements?.searches || 0);
      acc.candidateUnlocks += Number(item.entitlements?.unlocks || 0);
    } else if (item.type === "ai_addon") {
      acc.aiCredits += Number(item.entitlements?.credits || 0);
    }
    return acc;
  }, { availableJobCredits: 0, featuredJobCredits: 0, activeJobLimit: 0, jobDurationDays: 0, customQuestions: 0, resumeSearchCredits: 0, candidateUnlocks: 0, aiCredits: 0 });

  if (planItem) {
    const planKey = normalizeRecruiterPlanKey(planItem.planKey);
    if (!getRecruiterBillingPlan(planKey)) throw new ApiError(400, "Payment plan is invalid.");
    const planSnapshot = buildRecruiterPlanSnapshot(planKey);
    const paid = planItem.entitlements || {};
    planSnapshot.availableJobCredits = Number(previousPlan.availableJobCredits || 0) + Number(paid.jobCredits ?? planSnapshot.availableJobCredits) + additions.availableJobCredits;
    planSnapshot.activeJobLimit = Math.max(Number(previousPlan.activeJobLimit || 0), Number(paid.activeJobLimit ?? planSnapshot.activeJobLimit), additions.activeJobLimit);
    planSnapshot.featuredJobCredits = Number(previousPlan.featuredJobCredits || 0) + Number(paid.featuredCredits ?? planSnapshot.featuredJobCredits) + additions.featuredJobCredits;
    planSnapshot.resumeSearchCredits = Number(previousPlan.resumeSearchCredits || 0) + Number(paid.resumeSearches ?? planSnapshot.resumeSearchCredits) + additions.resumeSearchCredits;
    planSnapshot.candidateUnlocks = Number(previousPlan.candidateUnlocks || 0) + Number(paid.candidateUnlocks ?? planSnapshot.candidateUnlocks) + additions.candidateUnlocks;
    planSnapshot.interviewCredits = Number(previousPlan.interviewCredits || 0) + Number(paid.interviewCredits ?? planSnapshot.interviewCredits);
    planSnapshot.aiCredits = Number(previousPlan.aiCredits || 0) + Number(paid.aiCredits ?? planSnapshot.aiCredits) + additions.aiCredits;
    planSnapshot.endorsementCredits = Number(previousPlan.endorsementCredits || 0) + Number(paid.endorsementCredits ?? planSnapshot.endorsementCredits);
    planSnapshot.jobDurationDays = Math.max(Number(previousPlan.jobDurationDays || 0), Number(paid.durationDays ?? planSnapshot.jobDurationDays), additions.jobDurationDays);
    planSnapshot.customScreeningQuestionsPerJob = Math.max(Number(previousPlan.customScreeningQuestionsPerJob || 0), Number(paid.customQuestions ?? planSnapshot.customScreeningQuestionsPerJob), additions.customQuestions);
    planSnapshot.analyticsLevel = paid.analyticsLevel || planSnapshot.analyticsLevel;
    planSnapshot.billingCycle = planItem.billingCycle;
    const now = new Date();
    const promotionalDays = Number(activation.metadata?.promotion?.durationDays || 0);
    const entitlementDays = activation.provider === "promotion" && Number.isInteger(promotionalDays) && promotionalDays >= 1 && promotionalDays <= 365
      ? promotionalDays
      : planItem.billingCycle === "annual" ? 365 : 30;
    planSnapshot.expiresAt = calculateExtendedExpiry(previousPlan.expiresAt, entitlementDays, now);
    planSnapshot.sourceTransactionId = activation._id;
    planSnapshot.appliedTransactionIds = [
      ...(previousPlan.appliedTransactionIds || []),
      activation._id,
    ];
    planSnapshot.cancellation = { status: "none" };
    const planUpdate = await Recruiter.updateOne(
      { _id: recruiterId, user: userId, "plan.appliedTransactionIds": { $ne: activation._id } },
      { $set: { plan: planSnapshot } },
      sessionOptions(session)
    );
    if (!planUpdate.modifiedCount) {
      const currentRecruiter = await applySession(
        Recruiter.findById(recruiterId).select("plan.appliedTransactionIds"),
        session
      );
      if (
        !(currentRecruiter?.plan?.appliedTransactionIds || []).some(
          (id) => String(id) === String(activation._id)
        )
      ) {
        throw new ApiError(
          409,
          "Recruiter plan changed while payment activation was running. No payment entitlements were applied."
        );
      }
    }
  } else {
    const addonUpdate = await Recruiter.updateOne(
      { _id: recruiterId, user: userId, "plan.appliedTransactionIds": { $ne: activation._id } },
      {
        $inc: {
          "plan.availableJobCredits": additions.availableJobCredits,
          "plan.featuredJobCredits": additions.featuredJobCredits,
          "plan.resumeSearchCredits": additions.resumeSearchCredits,
          "plan.candidateUnlocks": additions.candidateUnlocks,
          "plan.aiCredits": additions.aiCredits,
        },
        $max: {
          "plan.activeJobLimit": additions.activeJobLimit,
          "plan.jobDurationDays": additions.jobDurationDays,
          "plan.customScreeningQuestionsPerJob": additions.customQuestions,
        },
        $addToSet: { "plan.appliedTransactionIds": activation._id },
      },
      sessionOptions(session)
    );
    if (!addonUpdate.modifiedCount) {
      const currentRecruiter = await applySession(
        Recruiter.findById(recruiterId).select("plan.appliedTransactionIds"),
        session
      );
      if (
        !(currentRecruiter?.plan?.appliedTransactionIds || []).some(
          (id) => String(id) === String(activation._id)
        )
      ) {
        throw new ApiError(
          409,
          "Recruiter credits changed while payment activation was running. No duplicate credits were applied."
        );
      }
    }
  }

  const recruiter = await applySession(
    Recruiter.findById(recruiterId)
      .populate("user", "name email phone"),
    session
  );
  const paymentReference = String(
    metadata.tracking_id || metadata.bank_ref_no || metadata.order_id || ""
  ).trim().slice(0, 120);
  const transactionForInvoice = {
    ...activation.toObject(),
    status: "paid",
    paidAt,
    providerPaymentIntentId: paymentReference,
  };
  const number = buildInvoiceNumber(transactionForInvoice);
  const invoice = buildTaxInvoice({
    invoiceNumber: number,
    transaction: transactionForInvoice,
    accountType: "recruiter",
    billingSnapshot: activation.metadata?.billingSnapshot,
    billTo: {
      name: recruiter?.companyName || recruiter?.user?.name,
      email: recruiter?.user?.email || recruiter?.contactPerson?.email,
      phone: recruiter?.user?.phone || recruiter?.contactPerson?.phone,
      address: recruiter?.address,
      gstin: recruiter?.verification?.gstLookup?.gstin,
    },
    description: activation.planName,
  });
  const updatedTransaction = await RecruiterTransaction.findOneAndUpdate(
    { _id: activation._id, status: "processing" },
    {
      $set: {
        providerPaymentIntentId: paymentReference,
        status: "paid",
        recordType: "financial_transaction",
        processingAt: null,
        paidAt,
        "metadata.purchase.previousPlan": previousPlan,
        "metadata.purchase.grantedItems": items,
        "metadata.retention": {
          category: "statutory_financial_record",
          policyVersion: 1,
          retainedAt: paidAt,
        },
        "metadata.ccavenueResponse": getSafeCcavenueMetadata(metadata),
        invoice: { number, generatedAt: paidAt, details: invoice },
      },
    },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (updatedTransaction) return updatedTransaction;

  const current = await applySession(
    RecruiterTransaction.findById(activation._id),
    session
  );
  if (current?.status === "paid") return current;
  throw new ApiError(409, "Recruiter payment activation could not be finalized.");
};

export const activateRecruiterPlanFromTransaction = async (transaction, metadata = {}) => {
  const work = (session) =>
    activateRecruiterPayment(transaction._id, metadata, session);
  const updated = await runMongoTransaction(work, {
    fallbackWork: () => work(null),
  });
  if (updated?.status === "paid" && updated.invoice?.details) {
    await queueInvoiceDelivery({
      accountType: "recruiter",
      transactionId: updated._id,
      recipient: updated.invoice.details.customer?.email,
      invoice: updated.invoice.details,
    });
  }
  return updated;
};

export const redeemRecruiterPromotionCoupon = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id });
  if (!recruiter) throw new ApiError(400, "Complete your recruiter profile before redeeming this offer.");
  await requireBillingPermission(recruiter, req.user._id, "billing:manage");
  const coupon = await getRedeemableRecruiterCoupon({ code: req.body?.couponCode, planKey: req.body?.planKey, billingCycle: req.body?.billingCycle });
  const catalog = await loadRecruiterBillingCatalog();
  const quote = quoteRecruiterCart([{ type: "job_plan", planKey: coupon.planKey, billingCycle: coupon.billingCycle }], catalog);
  const id = `KJRP${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const createAndActivate = async (session) => {
    const reservation = await reserveOfferRedemption({ accountType: "recruiter", campaignKey: coupon.campaignKey, userId: req.user._id, providerSessionId: id, planKey: coupon.planKey, conditions: { audience: "all", maxRedemptions: coupon.maxRedemptions, perUserLimit: coupon.perUserLimit }, session });
    const documents = await RecruiterTransaction.create([{
      user: req.user._id, recruiter: recruiter._id, planKey: coupon.planKey, planName: quote.items[0].name,
      purchaseType: "plan", items: quote.items, amount: 0, currency: "inr", provider: "promotion", providerSessionId: id, status: "created",
      metadata: {
        promotion: { couponId: coupon._id, code: coupon.code, durationDays: coupon.durationDays },
        pricing: { originalAmount: quote.amount, discountAmount: quote.amount, offerApplied: true, offerLabel: coupon.name, offerKey: coupon.campaignKey, offerReservationRequired: true, offerReservationId: reservation.campaignId },
        request: { orderId: id, planKey: coupon.planKey, billingCycle: coupon.billingCycle, amount: 0, couponRedemption: true },
      },
    }], session ? { session } : undefined);
    return activateRecruiterPayment(documents[0]._id, { order_status: "Promotion redeemed", tracking_id: id }, session);
  };
  const fallbackWork = async () => {
    try { return await createAndActivate(null); }
    catch (error) {
      await releaseOfferReservation({ accountType: "recruiter", campaignKey: coupon.campaignKey, providerSessionId: id }).catch(() => {});
      await RecruiterTransaction.deleteOne({ provider: "promotion", providerSessionId: id, status: { $ne: "paid" } }).catch(() => {});
      throw error;
    }
  };
  const transaction = await runMongoTransaction(createAndActivate, { fallbackWork });
  if (transaction?.status === "paid") {
    await RecruiterOfferRecipient.findOneAndUpdate(
      { coupon: coupon._id, user: req.user._id },
      { $set: { status: "claimed", claimedAt: new Date() } }
    ).catch((error) => console.error("Unable to record recruiter offer claim:", error.message));
  }
  res.json({ success: true, message: `Coupon redeemed. Recruiter ${coupon.planKey} is active for ${coupon.durationDays} days.`, data: { activated: transaction?.status === "paid", orderId: id, planKey: coupon.planKey, billingCycle: coupon.billingCycle } });
});

export const createRecruiterCheckoutSession = asyncHandler(async (req, res) => {
  const requestedItems = Array.isArray(req.body?.items)
    ? req.body.items
    : [{ type: "job_plan", planKey: req.body?.planKey, billingCycle: req.body?.billingCycle || "monthly" }];
  const [billingCatalog, taxSettings] = await Promise.all([
    loadRecruiterBillingCatalog(),
    loadBillingTaxSettings(),
  ]);
  let quote = quoteRecruiterCart(requestedItems, billingCatalog);
  const primaryPlan = quote.items.find((item) => item.type === "job_plan");
  const planKey = primaryPlan?.planKey || `cart_${quote.items.map((item) => item.type).join("_")}`;
  const planName = quote.items.length === 1 ? quote.items[0].name : "KitchenJobs recruiter cart";

  const recruiter = await Recruiter.findOne({ user: req.user._id });
  if (!recruiter) {
    throw new ApiError(
      400,
      "Complete your recruiter company profile before buying a plan."
    );
  }
  await requireBillingPermission(recruiter, req.user._id, "billing:manage");
  const billingCountry = String(recruiter.address?.country || "India").trim().toLowerCase();
  if (!["india", "in"].includes(billingCountry) || !getIndianStateCode(recruiter.address?.state)) {
    throw new ApiError(400, "Add a valid Indian state and country to the company billing address before continuing to payment.");
  }
  if (primaryPlan) {
    const configuredPlan = billingCatalog.products.jobPlans.find(
      (plan) => plan.key === primaryPlan.planKey
    );
    const eligible = await evaluateOfferEligibility({
      offer: configuredPlan?.offer,
      userId: req.user._id,
      accountType: "recruiter",
      planKey: primaryPlan.planKey,
      baseAmount: primaryPlan.originalAmount,
    });
    quote = quoteRecruiterCart(requestedItems, billingCatalog, {
      offerEligibilityByPlan: { [primaryPlan.planKey]: eligible },
    });
  }
  const originalBaseAmount = quote.items.reduce(
    (sum, item) => sum + Number(item.originalAmount ?? item.amount),
    0
  );
  const taxPricing = calculateExclusiveGst({
    originalBaseAmount,
    discountedBaseAmount: quote.amount,
    gstRate: taxSettings.gstRate,
  });
  const currentPlanKey = normalizeRecruiterPlanKey(recruiter.plan?.name);
  const requestedPlanKey = primaryPlan?.planKey;
  const rank = { free: 0, starter: 1, growth: 2, professional: 3, enterprise: 4 };
  if (requestedPlanKey && isPaidPlanDowngrade({ currentKey: currentPlanKey, requestedKey: requestedPlanKey, expiresAt: recruiter.plan?.expiresAt, ranks: rank })) {
    throw new ApiError(409, "Downgrades are scheduled after the current recruiter plan expires. Contact support to schedule this change.");
  }

  const ccavenue = getCcavenueConfig();
  const { redirectUrl, cancelUrl } = buildCcavenueReturnUrls();
  const orderId = createCcavenueOrderId();

  const requestPayload = validateCcavenueCheckoutPayload({
    tid: createCcavenueTid(),
    merchant_id: ccavenue.merchantId,
    order_id: orderId,
    currency: "INR",
    amount: formatAmountInRupees(taxPricing.grandTotal),
    redirect_url: redirectUrl,
    cancel_url: cancelUrl,
    language: "EN",
    billing_name: sanitizeCcavenueName(
      req.user.name || recruiter.contactPerson?.name || "Recruiter"
    ),
    billing_email: sanitizeCcavenueEmail(
      req.user.email || recruiter.contactPerson?.email || ""
    ),
    billing_tel: sanitizeCcavenuePhone(
      req.user.phone || recruiter.contactPerson?.phone || ""
    ),
    merchant_param1: "recruiter_cart",
    merchant_param2: planKey,
    merchant_param3: String(req.user._id),
    merchant_param4: String(recruiter._id),
  });

  const configuredPlan = primaryPlan
    ? billingCatalog.products.jobPlans.find(
        (plan) => plan.key === primaryPlan.planKey
      )
    : null;
  const appliedPlanOffer = quote.items.find(
    (item) => item.type === "job_plan" && item.offerApplied
  );
  let offerReservation = null;
  if (
    appliedPlanOffer?.offerKey &&
    offerRequiresReservation(configuredPlan?.offer)
  ) {
    offerReservation = await reserveOfferRedemption({
      accountType: "recruiter",
      campaignKey: appliedPlanOffer.offerKey,
      userId: req.user._id,
      providerSessionId: orderId,
      planKey: appliedPlanOffer.planKey,
      conditions: configuredPlan?.offer?.conditions,
    });
  }

  try {
    await RecruiterTransaction.findOneAndUpdate(
      {
        provider: "ccavenue",
        providerSessionId: orderId,
      },
      {
        $setOnInsert: {
        user: req.user._id,
        recruiter: recruiter._id,
        planKey,
        planName,
        purchaseType: "cart",
        items: quote.items,
        amount: taxPricing.grandTotal,
        currency: quote.currency,
        provider: "ccavenue",
        providerSessionId: orderId,
        status: "created",
        metadata: {
          billingSnapshot: {
            name: recruiter.companyName || req.user.name,
            email: req.user.email || recruiter.contactPerson?.email,
            phone: req.user.phone || recruiter.contactPerson?.phone,
            address: recruiter.address?.toObject?.() || recruiter.address || {},
            city: recruiter.address?.city,
            state: recruiter.address?.state,
            postalCode: recruiter.address?.pincode,
            country: recruiter.address?.country || "India",
            gstin: recruiter.verification?.gstLookup?.gstin || "",
          },
          pricing: {
            ...taxPricing,
            originalAmount: taxPricing.originalBaseAmount,
            offerApplied: quote.items.some((item) => item.offerApplied),
            offerLabel: quote.items.find((item) => item.offerApplied)?.offerLabel || "",
            offerKey: appliedPlanOffer?.offerKey || quote.items.find((item) => item.offerApplied)?.offerKey || "",
            offerReservationRequired: Boolean(offerReservation),
            offerReservationId: offerReservation?.campaignId || "",
          },
          request: {
            orderId,
            amount: requestPayload.amount,
            baseAmount: taxPricing.taxableAmount,
            taxAmount: taxPricing.taxAmount,
            currency: requestPayload.currency,
            planKey,
            items: quote.items,
            redirectUrl,
            tid: requestPayload.tid,
            encryptionVersion: ccavenue.encryptionVersion,
            gatewayHost: new URL(ccavenue.paymentUrl).hostname,
          },
        },
        },
      },
      { upsert: true }
    );
  } catch (error) {
    if (offerReservation) {
      await releaseOfferReservation({
        accountType: "recruiter",
        campaignKey: appliedPlanOffer.offerKey,
        reservationId: offerReservation.campaignId,
        providerSessionId: orderId,
      }).catch(() => {});
    }
    throw error;
  }

  const encRequest = encryptCcavenueRequest(
    requestPayload,
    ccavenue.workingKey,
    ccavenue.encryptionVersion
  );

  res.status(200).json({
    success: true,
    data: {
      provider: "ccavenue",
      orderId,
      url: ccavenue.paymentUrl,
      method: "POST",
      fields: {
        encRequest,
        access_code: ccavenue.accessCode,
      },
    },
  });
});

export const confirmRecruiterCheckoutSession = asyncHandler(async (req, res) => {
  const sessionId = String(req.body?.sessionId || req.body?.orderId || "").trim();

  if (!sessionId) {
    throw new ApiError(400, "Payment session is invalid.");
  }

  const transaction = await RecruiterTransaction.findOne({
    providerSessionId: sessionId,
    user: req.user._id,
    provider: "ccavenue",
  });

  if (!transaction) {
    throw new ApiError(403, "This payment session does not belong to your account.");
  }

  if (transaction.status !== "paid") {
    const gateway = await getCcavenueOrderStatus({ orderId: transaction.providerSessionId });
    const gatewayAmount = Math.round(Number(gateway.order_amt || 0) * 100);
    const gatewayCurrency = String(gateway.order_currncy || gateway.order_currency || "").toLowerCase();
    if (
      String(gateway.order_no || "") === transaction.providerSessionId &&
      String(gateway.order_status || "").toLowerCase() === "successful" &&
      gatewayAmount === transaction.amount &&
      gatewayCurrency === transaction.currency
    ) {
      const activated = await activateRecruiterPlanFromTransaction(transaction, gateway);
      if (activated?.status !== "paid") throw new ApiError(409, "Payment activation is already in progress. Please refresh shortly.");
      transaction.status = activated.status;
      transaction.paidAt = activated.paidAt;
    } else {
      throw new ApiError(409, "Payment is not confirmed yet. Please wait a few seconds and refresh.");
    }
  }

  res.status(200).json({
    success: true,
    message: "Recruiter plan activated successfully.",
    data: {
      transaction: {
        id: transaction._id,
        planName: transaction.planName,
        status: transaction.status,
        paidAt: transaction.paidAt,
      },
    },
  });
});

export const getRecruiterBillingTransactions = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id }).select("_id company");
  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }
  await requireBillingPermission(recruiter, req.user._id, "billing:view");

  const transactions = await RecruiterTransaction.find({
    user: req.user._id,
    recruiter: recruiter._id,
  })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      transactions: transactions.map(formatBillingTransaction),
    },
  });
});

export const getRecruiterBillingInvoice = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id }).populate(
    "user",
    "name email phone"
  );

  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }
  await requireBillingPermission(recruiter, req.user._id, "billing:view");

  const transaction = await RecruiterTransaction.findOne({
    _id: req.params.transactionId,
    user: req.user._id,
    recruiter: recruiter._id,
  }).lean();

  if (!transaction || !isInvoiceEligibleStatus(transaction.status)) {
    throw new ApiError(404, "Invoice not found.");
  }
  let invoice = transaction.invoice?.details;
  if (!invoice) {
    invoice = buildTaxInvoice({
      invoiceNumber: transaction.invoice?.number || buildInvoiceNumber(transaction),
      transaction,
      accountType: "recruiter",
      billingSnapshot: transaction.metadata?.billingSnapshot,
      billTo: {
        name: recruiter.companyName || recruiter.user?.name,
        email: recruiter.user?.email || recruiter.contactPerson?.email,
        phone: recruiter.user?.phone || recruiter.contactPerson?.phone,
        address: recruiter.address,
        gstin: recruiter.verification?.gstLookup?.gstin,
      },
      description: transaction.planName,
    });
    await RecruiterTransaction.updateOne({ _id: transaction._id, "invoice.details": { $exists: false } }, { $set: { "invoice.details": invoice } });
  }
  if (req.query.format === "pdf") {
    const pdf = await generateInvoicePdf(invoice);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${invoice.invoiceNumber}.pdf"`);
    return res.send(pdf);
  }

  res.status(200).json({
    success: true,
    data: {
      invoice,
    },
  });
});

export const requestRecruiterTransactionRefund = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id }).select("_id company");
  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }
  await requireBillingPermission(recruiter, req.user._id, "billing:manage");

  const transaction = await RecruiterTransaction.findOne({
    _id: req.params.transactionId,
    user: req.user._id,
    recruiter: recruiter._id,
  });

  if (!transaction) {
    throw new ApiError(404, "Payment transaction not found.");
  }

  if (transaction.status !== "paid" || transaction.provider === "promotion" || transaction.amount <= 0) {
    throw new ApiError(400, "Only paid gateway transactions can be submitted for refund review.");
  }

  if (!isRefundWindowOpen(transaction)) {
    throw new ApiError(400, "Refund requests are available only within 7 days of payment.");
  }

  transaction.status = "refund_requested";
  transaction.refund = {
    ...(transaction.refund?.toObject?.() || transaction.refund || {}),
    requestedAt: new Date(),
    requestedBy: req.user._id,
    reason: sanitizeText(req.body?.reason || "Refund requested by recruiter.", 500),
  };
  await transaction.save();

  res.status(200).json({
    success: true,
    message: "Refund request submitted successfully. Admin will review it.",
    data: { transaction: formatBillingTransaction(transaction.toObject()) },
  });
});

export const requestRecruiterPlanCancellation = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id });
  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }
  await requireBillingPermission(recruiter, req.user._id, "billing:manage");

  const now = new Date();
  const expiry = recruiter.plan?.expiresAt
    ? new Date(recruiter.plan.expiresAt)
    : null;
  if (
    normalizeRecruiterPlanKey(recruiter.plan?.name) === "free" ||
    !expiry ||
    !Number.isFinite(expiry.getTime()) ||
    expiry <= now
  ) {
    throw new ApiError(400, "There is no active paid recruiter plan to cancel.");
  }
  recruiter.plan.cancellation = {
    status: "cancelled",
    reason: sanitizeText(req.body?.reason || "Recruiter confirmed plan end at expiry.", 500),
    requestedAt: now,
    resolvedAt: now,
    effectiveAt: expiry,
    resolution: "one_time_plan_expires",
  };
  await recruiter.save();

  res.status(200).json({
    success: true,
    message: "This is a one-time plan and does not auto-renew. Your paid access remains active until its expiry date, and no future payment will be taken automatically.",
    data: {
      cancellation: recruiter.plan.cancellation,
    },
  });
});

export const handleRecruiterCcavenueReturn = asyncHandler(async (req, res) => {
  const clientUrl = getClientUrl();
  let responsePayload;
  try {
    const ccavenue = getCcavenueConfig();
    responsePayload = decryptCcavenueResponse(
      req.body?.encResp,
      ccavenue.workingKey,
      ccavenue.encryptionVersion
    );
  } catch {
    return res.redirect(
      303,
      `${clientUrl}/recruiter/billing?payment=failed&reason=invalid_response`
    );
  }

  const orderId = String(responsePayload.order_id || "").trim();
  const orderStatus = String(responsePayload.order_status || "").trim();

  if (!orderId) {
    return res.redirect(
      303,
      `${clientUrl}/recruiter/billing?payment=failed&reason=invalid_order`
    );
  }

  const transaction = await RecruiterTransaction.findOne({
    provider: "ccavenue",
    providerSessionId: orderId,
  });

  if (!transaction) {
    return res.redirect(
      303,
      `${clientUrl}/recruiter/billing?payment=failed&order_id=${encodeURIComponent(orderId)}`
    );
  }

  const paidAmountInPaise = Math.round(Number(responsePayload.amount || 0) * 100);
  const amountMatches =
    Number.isFinite(paidAmountInPaise) && paidAmountInPaise === transaction.amount;
  const currencyMatches =
    String(responsePayload.currency || "").trim().toLowerCase() ===
    String(transaction.currency || "").trim().toLowerCase();
  const metadataMatches =
    ["recruiter_plan", "recruiter_cart"].includes(responsePayload.merchant_param1) &&
    responsePayload.merchant_param2 === transaction.planKey &&
    responsePayload.merchant_param3 === String(transaction.user) &&
    responsePayload.merchant_param4 === String(transaction.recruiter);

  if (
    orderStatus.toLowerCase() === "success" &&
    amountMatches &&
    currencyMatches &&
    metadataMatches
  ) {
    if (transaction.status !== "paid") {
      await activateRecruiterPlanFromTransaction(transaction, responsePayload);
    }

    return res.redirect(
      303,
      `${clientUrl}/recruiter/billing?payment=success&order_id=${encodeURIComponent(orderId)}`
    );
  }

  const status = orderStatus.toLowerCase() === "aborted" ? "cancelled" : "failed";

  await RecruiterTransaction.updateOne(
    { _id: transaction._id, status: { $in: ["created", "failed", "cancelled"] } },
    {
      $set: {
        status,
        metadata: {
          ...(transaction.metadata || {}),
          ccavenueResponse: getSafeCcavenueMetadata(responsePayload),
          amountMismatch: !amountMatches,
          currencyMismatch: !currencyMatches,
          metadataMismatch: !metadataMatches,
        },
      },
    }
  );

  return res.redirect(
    303,
    `${clientUrl}/recruiter/billing?payment=${status}&order_id=${encodeURIComponent(orderId)}`
  );
});
