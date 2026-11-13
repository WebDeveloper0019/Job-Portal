import crypto from "crypto";
import Candidate from "../models/Candidate.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import RecruiterOfferRecipient from "../models/RecruiterOfferRecipient.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { CANDIDATE_PLAN_CATALOG, getActiveCandidatePlan, quoteCandidatePlan } from "../utils/candidatePlans.js";
import { applyCandidateOffer, loadCandidateBillingCatalog } from "../utils/candidateBillingCatalog.js";
import User from "../models/user.model.js";
import { buildTaxInvoice, getIndianStateCode, isInvoiceEligibleStatus } from "../utils/taxInvoice.js";
import { queueInvoiceDelivery } from "../utils/invoiceDelivery.js";
import { evaluateOfferEligibility } from "../utils/offerEligibility.js";
import { calculateExtendedExpiry, isPaidPlanDowngrade } from "../utils/billingLifecycle.js";
import { applySession, runMongoTransaction, sessionOptions } from "../utils/mongoTransaction.js";
import {
  redeemOfferReservation,
  offerRequiresReservation,
  releaseOfferReservation,
  reserveOfferRedemption,
} from "../utils/offerReservations.js";
import { decryptCcavenueResponse, encryptCcavenueRequest, getCcavenueConfig, getCcavenueOrderStatus, validateCcavenueCheckoutPayload } from "../utils/ccavenue.js";
import {
  getRedeemableCandidateCoupon,
} from "../utils/launchPromotion.js";
import { addExclusiveGstToQuote, calculateExclusiveGst, loadBillingTaxSettings } from "../utils/billingTax.js";

const clientUrl = () => String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
const serverOrigin = () => {
  try { return new URL(String(process.env.SERVER_URL || process.env.API_BASE_URL || process.env.BACKEND_URL || "http://localhost:5000")).origin; }
  catch { throw new ApiError(503, "Payment callback URL is not configured correctly."); }
};
const clean = (value, length = 80) => String(value || "").trim().slice(0, length);
const cleanName = (value) => clean(value, 60).replace(/[^A-Za-z ]+/g, " ").replace(/\s+/g, " ").trim() || "Candidate";
const cleanEmail = (value) => clean(value, 70).replace(/[^A-Za-z0-9@._+-]/g, "");
const cleanPhone = (value) => String(value || "").replace(/\D+/g, "").slice(-20);
const cleanBillingText = (value, length = 100) => clean(value, length)
  .replace(/[<>\r\n\t]/g, " ")
  .replace(/\s+/g, " ")
  .trim();
const cleanPostalCode = (value) => cleanBillingText(value, 20).replace(/[^A-Za-z0-9 -]/g, "");
const orderId = () => `KJC${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const tid = () => `${Date.now()}${crypto.randomInt(1000, 10000)}`;
const invoiceNumber = (transaction) => `INV-KJC-${new Date(transaction.paidAt || transaction.createdAt || Date.now()).getFullYear()}-${String(transaction.providerSessionId).replace(/[^A-Za-z0-9]/g, "").slice(-8).toUpperCase()}`;
const refundOpen = (transaction) => Boolean(transaction?.paidAt && Date.now() - new Date(transaction.paidAt).getTime() <= 7 * 86400000);

const publicCatalog = async (userId) => {
  const [catalog, taxSettings] = await Promise.all([
    loadCandidateBillingCatalog(),
    loadBillingTaxSettings(),
  ]);
  return Promise.all(catalog.plans.map(async (plan) => {
    const eligible = plan.key === "free" ? false : await evaluateOfferEligibility({
      offer: plan.offer, userId, accountType: "candidate", planKey: plan.key, baseAmount: Math.min(plan.monthlyAmount, plan.yearlyAmount),
    });
    return {
      ...plan,
      monthlyPricing: addExclusiveGstToQuote({ ...applyCandidateOffer(plan, "monthly", new Date(), eligible), gstRate: taxSettings.gstRate }),
      yearlyPricing: addExclusiveGstToQuote({ ...applyCandidateOffer(plan, "yearly", new Date(), eligible), gstRate: taxSettings.gstRate }),
    };
  }));
};

export const getCandidatePlans = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id }).lean();
  res.json({ success: true, data: { plans: await publicCatalog(req.user._id), currentPlan: getActiveCandidatePlan(candidate?.plan) } });
});

export const getCandidateBillingTransactions = asyncHandler(async (req, res) => {
  const transactions = await CandidateTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, data: { transactions: transactions.map((item) => ({ id: item._id, planKey: item.planKey, planName: item.planName, billingCycle: item.billingCycle, amount: item.amount, currency: item.currency, status: item.status, provider: item.provider, orderId: item.providerSessionId, paidAt: item.paidAt, createdAt: item.createdAt, invoiceNumber: item.invoice?.number, pricing: item.metadata?.pricing || {}, refund: item.refund, refundEligible: item.status === "paid" && item.provider !== "promotion" && item.amount > 0 && refundOpen(item) })) } });
});

export const createCandidateCheckout = asyncHandler(async (req, res) => {
  const [catalog, taxSettings] = await Promise.all([
    loadCandidateBillingCatalog(),
    loadBillingTaxSettings(),
  ]);
  const configuredPlan = catalog.plans.find((plan) => plan.key === String(req.body?.planKey || "").toLowerCase());
  const baseQuote = quoteCandidatePlan(req.body?.planKey, req.body?.billingCycle);
  const offerEligible = configuredPlan ? await evaluateOfferEligibility({
    offer: configuredPlan.offer,
    userId: req.user._id,
    accountType: "candidate",
    planKey: configuredPlan.key,
    baseAmount: req.body?.billingCycle === "yearly" ? configuredPlan.yearlyAmount : configuredPlan.monthlyAmount,
  }) : false;
  const quote = configuredPlan
    ? quoteCandidatePlan(req.body?.planKey, req.body?.billingCycle, applyCandidateOffer(configuredPlan, req.body?.billingCycle, new Date(), offerEligible))
    : baseQuote;
  const taxPricing = calculateExclusiveGst({
    originalBaseAmount: quote.originalAmount ?? quote.amount,
    discountedBaseAmount: quote.amount,
    gstRate: taxSettings.gstRate,
  });
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(400, "Complete your candidate profile before buying a plan.");
  const activePlan = getActiveCandidatePlan(candidate.plan);
  const rank = { free: 0, pro: 1, premium: 2 };
  if (activePlan.key !== "free" && isPaidPlanDowngrade({ currentKey: activePlan.key, requestedKey: quote.key, expiresAt: activePlan.expiresAt, ranks: rank })) {
    throw new ApiError(409, "Downgrades are scheduled after the current paid plan expires. Contact support to schedule this change.");
  }
  const gateway = getCcavenueConfig();
  const checkoutMode = String(process.env.CCAVENUE_CANDIDATE_CHECKOUT_MODE || "redirect").trim().toLowerCase();
  if (!["redirect", "iframe"].includes(checkoutMode)) throw new ApiError(503, "Candidate checkout mode is invalid.");
  if (checkoutMode === "iframe" && gateway.encryptionVersion !== "aes128") throw new ApiError(503, "CCAvenue iframe checkout requires the AES-128 integration kit.");
  const callbackUrl = `${serverOrigin()}/api/v1/candidate/billing/ccavenue/return`;
  const id = orderId();
  const billing = {
    name: cleanName(req.body?.billing?.name || req.user.name),
    email: cleanEmail(req.body?.billing?.email || req.user.email),
    phone: cleanPhone(req.body?.billing?.phone || req.user.phone),
    address: cleanBillingText(req.body?.billing?.address, 150),
    city: cleanBillingText(req.body?.billing?.city || candidate.currentCity, 60),
    state: cleanBillingText(req.body?.billing?.state, 60),
    postalCode: cleanPostalCode(req.body?.billing?.postalCode),
    country: cleanBillingText(req.body?.billing?.country || candidate.country || "India", 60),
  };
  if (!billing.email || !billing.phone || !billing.address || !billing.city || !billing.state || !billing.postalCode || !billing.country) {
    throw new ApiError(400, "Complete all billing details before continuing to payment.");
  }
  if (!["india", "in"].includes(billing.country.toLowerCase()) || !getIndianStateCode(billing.state)) {
    throw new ApiError(400, "Choose a valid Indian billing state and country before continuing to payment.");
  }
  const payload = validateCcavenueCheckoutPayload({
    tid: tid(), merchant_id: gateway.merchantId, order_id: id, currency: "INR",
    amount: (taxPricing.grandTotal / 100).toFixed(2), redirect_url: callbackUrl, cancel_url: callbackUrl, language: "EN",
    billing_name: billing.name, billing_email: billing.email, billing_tel: billing.phone,
    billing_address: billing.address, billing_city: billing.city, billing_state: billing.state,
    billing_zip: billing.postalCode, billing_country: billing.country,
    ...(checkoutMode === "iframe" ? { integration_type: "iframe_normal" } : {}),
    merchant_param1: "candidate_plan", merchant_param2: quote.key, merchant_param3: String(req.user._id), merchant_param4: String(candidate._id), merchant_param5: quote.billingCycle,
  });
  const encRequest = encryptCcavenueRequest(payload, gateway.workingKey, gateway.encryptionVersion);
  const iframeUrl = checkoutMode === "iframe" ? new URL(gateway.paymentUrl) : null;
  if (iframeUrl) {
    iframeUrl.searchParams.set("merchant_id", gateway.merchantId);
    iframeUrl.searchParams.set("encRequest", encRequest);
    iframeUrl.searchParams.set("access_code", gateway.accessCode);
  }
  let offerReservation = null;
  if (
    quote.offerApplied &&
    quote.offerKey &&
    offerRequiresReservation(configuredPlan?.offer)
  ) {
    offerReservation = await reserveOfferRedemption({
      accountType: "candidate",
      campaignKey: quote.offerKey,
      userId: req.user._id,
      providerSessionId: id,
      planKey: quote.key,
      conditions: configuredPlan?.offer?.conditions,
    });
  }
  try {
    await CandidateTransaction.create({
      user: req.user._id,
      candidate: candidate._id,
      planKey: quote.key,
      planName: quote.name,
      billingCycle: quote.billingCycle,
      amount: taxPricing.grandTotal,
      currency: quote.currency,
      providerSessionId: id,
      metadata: {
        pricing: {
          ...taxPricing,
          originalAmount: taxPricing.originalBaseAmount,
          offerApplied: Boolean(quote.offerApplied),
          offerLabel: quote.offerLabel || "",
          offerKey: quote.offerKey || "",
          offerReservationRequired: Boolean(offerReservation),
          offerReservationId: offerReservation?.campaignId || "",
        },
        request: {
          orderId: id,
          planKey: quote.key,
          billingCycle: quote.billingCycle,
          amount: taxPricing.grandTotal,
          baseAmount: taxPricing.taxableAmount,
          taxAmount: taxPricing.taxAmount,
          billing,
          checkoutMode,
        },
      },
    });
  } catch (error) {
    if (offerReservation) {
      await releaseOfferReservation({
        accountType: "candidate",
        campaignKey: quote.offerKey,
        reservationId: offerReservation.campaignId,
        providerSessionId: id,
      }).catch(() => {});
    }
    throw error;
  }
  res.json({ success: true, data: { provider: "ccavenue", orderId: id, checkoutMode, iframeUrl: iframeUrl?.toString(), url: gateway.paymentUrl, method: "POST", fields: { encRequest, access_code: gateway.accessCode } } });
});

const activateCandidatePayment = async (transactionId, response = {}, session) => {
  const processingAt = new Date();
  const locked = await CandidateTransaction.findOneAndUpdate(
    { _id: transactionId, $or: [{ status: { $in: ["created", "failed"] } }, { status: "processing", processingAt: { $lt: new Date(Date.now() - 5 * 60_000) } }] },
    { $set: { status: "processing", processingAt } },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (!locked) {
    return applySession(CandidateTransaction.findById(transactionId), session);
  }

  const promotionalDays = Number(locked.metadata?.promotion?.durationDays || 0);
  const days = locked.provider === "promotion" && Number.isInteger(promotionalDays) && promotionalDays >= 1 && promotionalDays <= 365
    ? promotionalDays
    : locked.billingCycle === "yearly" ? 365 : 30;
  const candidate = await applySession(
    Candidate.findOne({ _id: locked.candidate, user: locked.user }),
    session
  );
  if (!candidate) throw new ApiError(404, "Candidate profile no longer exists.");

  const capturedPlan =
    locked.metadata?.purchase?.previousPlan ||
    candidate.plan?.toObject?.() ||
    candidate.plan ||
    { name: "free", billingCycle: "free" };
  const capturedPaidAt =
    locked.metadata?.activation?.paidAt || locked.paidAt || processingAt;

  // Persist the restoration snapshot before changing entitlements. This makes
  // the standalone-Mongo fallback compensation safe and keeps retries from
  // treating an already-granted plan as the previous plan.
  let activation = await CandidateTransaction.findOneAndUpdate(
    {
      _id: locked._id,
      status: "processing",
      "metadata.purchase.previousPlan": { $exists: false },
    },
    {
      $set: {
        "metadata.purchase.previousPlan": capturedPlan,
        "metadata.activation.paidAt": capturedPaidAt,
      },
    },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (!activation) {
    activation = await applySession(
      CandidateTransaction.findOne({ _id: locked._id, status: "processing" }),
      session
    );
  }
  if (!activation) {
    return applySession(CandidateTransaction.findById(locked._id), session);
  }

  const previousPlan =
    activation.metadata?.purchase?.previousPlan || capturedPlan;
  const paidAt = new Date(
    activation.metadata?.activation?.paidAt || capturedPaidAt
  );
  const expiresAt = calculateExtendedExpiry(previousPlan.expiresAt, days, paidAt);
  const grantedPlan = {
    name: activation.planKey,
    billingCycle: activation.billingCycle,
    startedAt: paidAt,
    expiresAt,
    sourceTransactionId: activation._id,
    cancellation: { status: "none" },
  };
  if (activation.metadata?.pricing?.offerReservationRequired) {
    await redeemOfferReservation({
      accountType: "candidate",
      campaignKey: activation.metadata.pricing.offerKey,
      reservationId: activation.metadata.pricing.offerReservationId,
      providerSessionId: activation.providerSessionId,
      session,
      now: paidAt,
    });
  }
  const planUpdate = await Candidate.updateOne(
    {
      _id: activation.candidate,
      user: activation.user,
      "plan.sourceTransactionId": { $ne: activation._id },
    },
    { $set: { plan: grantedPlan } },
    sessionOptions(session)
  );
  if (!planUpdate.modifiedCount) {
    const currentCandidate = await applySession(
      Candidate.findById(activation.candidate).select("plan.sourceTransactionId"),
      session
    );
    if (
      String(currentCandidate?.plan?.sourceTransactionId || "") !==
      String(activation._id)
    ) {
      throw new ApiError(
        409,
        "Candidate plan changed while payment activation was running. No payment entitlements were applied."
      );
    }
  }

  const user = await applySession(
    User.findById(activation.user).select("name email phone").lean(),
    session
  );
  const paymentReference = clean(
    response.tracking_id || response.bank_ref_no,
    120
  );
  const transactionForInvoice = {
    ...activation.toObject(),
    status: "paid",
    paidAt,
    providerPaymentIntentId: paymentReference,
  };
  const number = invoiceNumber(transactionForInvoice);
  const invoice = buildTaxInvoice({
    invoiceNumber: number,
    transaction: transactionForInvoice,
    accountType: "candidate",
    billingSnapshot: activation.metadata?.request?.billing,
    billTo: { name: user?.name, email: user?.email, phone: user?.phone },
    description: `${activation.planName} candidate membership (${activation.billingCycle})`,
  });
  const updated = await CandidateTransaction.findOneAndUpdate(
    { _id: activation._id, status: "processing" },
    {
      $set: {
        status: "paid",
        recordType: "financial_transaction",
        processingAt: null,
        paidAt,
        providerPaymentIntentId: paymentReference,
        "metadata.purchase.previousPlan": previousPlan,
        "metadata.purchase.grantedPlan": grantedPlan,
        "metadata.retention": {
          category: "statutory_financial_record",
          policyVersion: 1,
          retainedAt: paidAt,
        },
        "metadata.response": {
          orderStatus: clean(response.order_status, 40),
          trackingId: clean(response.tracking_id, 120),
          bankReference: clean(response.bank_ref_no, 120),
        },
        invoice: { number, generatedAt: paidAt, details: invoice },
      },
    },
    sessionOptions(session, { returnDocument: "after" })
  );
  if (updated) return updated;

  const current = await applySession(
    CandidateTransaction.findById(activation._id),
    session
  );
  if (current?.status === "paid") return current;
  throw new ApiError(409, "Candidate payment activation could not be finalized.");
};

export const activateCandidatePlanFromTransaction = async (transaction, response = {}) => {
  const work = (session) =>
    activateCandidatePayment(transaction._id, response, session);
  const updated = await runMongoTransaction(work, {
    fallbackWork: () => work(null),
  });
  if (updated?.status === "paid" && updated.invoice?.details) {
    await queueInvoiceDelivery({
      accountType: "candidate",
      transactionId: updated._id,
      recipient: updated.invoice.details.customer?.email,
      invoice: updated.invoice.details,
    });
  }
  return updated;
};

export const redeemCandidateLaunchCoupon = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) {
    throw new ApiError(400, "Complete your candidate profile before redeeming this offer.");
  }

  const coupon = await getRedeemableCandidateCoupon({
    code: req.body?.couponCode,
    planKey: req.body?.planKey,
    billingCycle: req.body?.billingCycle,
  });
  const id = `KJCP${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const createAndActivate = async (session) => {
    const reservation = await reserveOfferRedemption({
      accountType: "candidate",
      campaignKey: coupon.campaignKey,
      userId: req.user._id,
      providerSessionId: id,
      planKey: coupon.planKey,
      conditions: { audience: "all", maxRedemptions: coupon.maxRedemptions, perUserLimit: coupon.perUserLimit },
      session,
    });

    const documents = await CandidateTransaction.create([{
      user: req.user._id,
      candidate: candidate._id,
      planKey: coupon.planKey,
      planName: CANDIDATE_PLAN_CATALOG[coupon.planKey].name,
      billingCycle: coupon.billingCycle,
      amount: 0,
      currency: "inr",
      provider: "promotion",
      providerSessionId: id,
      status: "created",
      metadata: {
        promotion: { couponId: coupon._id, code: coupon.code, durationDays: coupon.durationDays },
        pricing: {
          originalAmount: coupon.billingCycle === "yearly" ? CANDIDATE_PLAN_CATALOG[coupon.planKey].yearlyAmount : CANDIDATE_PLAN_CATALOG[coupon.planKey].monthlyAmount,
          discountAmount: coupon.billingCycle === "yearly" ? CANDIDATE_PLAN_CATALOG[coupon.planKey].yearlyAmount : CANDIDATE_PLAN_CATALOG[coupon.planKey].monthlyAmount,
          offerApplied: true,
          offerLabel: coupon.name,
          offerKey: coupon.campaignKey,
          offerReservationRequired: true,
          offerReservationId: reservation.campaignId,
        },
        request: {
          orderId: id,
          planKey: coupon.planKey,
          billingCycle: coupon.billingCycle,
          amount: 0,
          couponRedemption: true,
        },
      },
    }], session ? { session } : undefined);

    return activateCandidatePayment(documents[0]._id, {
      order_status: "Promotion redeemed",
      tracking_id: id,
    }, session);
  };

  const fallbackWork = async () => {
    try {
      return await createAndActivate(null);
    } catch (error) {
      await releaseOfferReservation({
        accountType: "candidate",
        campaignKey: coupon.campaignKey,
        providerSessionId: id,
      }).catch(() => {});
      await CandidateTransaction.deleteOne({
        provider: "promotion",
        providerSessionId: id,
        status: { $ne: "paid" },
      }).catch(() => {});
      throw error;
    }
  };

  const transaction = await runMongoTransaction(createAndActivate, { fallbackWork });
  if (transaction?.status === "paid") {
    await RecruiterOfferRecipient.findOneAndUpdate(
      { coupon: coupon._id, user: req.user._id },
      { $set: { status: "claimed", claimedAt: new Date() } }
    ).catch(() => {});
  }
  res.json({
    success: true,
    message: `Coupon redeemed. Candidate ${CANDIDATE_PLAN_CATALOG[coupon.planKey].name} is active for ${coupon.durationDays} days.`,
    data: {
      activated: transaction?.status === "paid",
      orderId: id,
      planKey: coupon.planKey,
      billingCycle: coupon.billingCycle,
    },
  });
});

export const getCandidateInvoice = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id }).lean();
  if (!transaction || !isInvoiceEligibleStatus(transaction.status)) throw new ApiError(404, "Paid invoice not found.");
  let invoice = transaction.invoice?.details;
  if (!invoice) {
    invoice = buildTaxInvoice({
      invoiceNumber: transaction.invoice?.number || invoiceNumber(transaction),
      transaction,
      accountType: "candidate",
      billingSnapshot: transaction.metadata?.request?.billing,
      billTo: { name: req.user.name, email: req.user.email, phone: req.user.phone },
      description: `${transaction.planName} candidate membership (${transaction.billingCycle})`,
    });
    await CandidateTransaction.updateOne({ _id: transaction._id, "invoice.details": { $exists: false } }, { $set: { "invoice.details": invoice } });
  }
  res.json({ success: true, data: { invoice } });
});

export const requestCandidateRefund = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id });
  if (!transaction) throw new ApiError(404, "Payment transaction not found.");
  if (transaction.status !== "paid" || transaction.provider === "promotion" || transaction.amount <= 0 || !refundOpen(transaction)) throw new ApiError(400, "Refund requests are available for paid gateway transactions within 7 days of payment.");
  transaction.status = "refund_requested";
  transaction.refund = { requestedAt: new Date(), requestedBy: req.user._id, reason: clean(req.body?.reason || "Refund requested by candidate.", 500) };
  await transaction.save();
  res.json({ success: true, message: "Refund request submitted for admin review." });
});

export const requestCandidateCancellation = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(404, "Candidate profile not found.");
  if (getActiveCandidatePlan(candidate.plan).key === "free") throw new ApiError(400, "There is no paid candidate plan to cancel.");
  const now = new Date();
  candidate.plan.cancellation = {
    status: "cancelled",
    reason: clean(req.body?.reason || "Candidate confirmed plan end at expiry.", 500),
    requestedAt: now,
    resolvedAt: now,
    effectiveAt: candidate.plan.expiresAt,
    resolution: "one_time_plan_expires",
  };
  await candidate.save();
  res.json({
    success: true,
    message: "This is a one-time plan and does not auto-renew. Your paid access remains active until its expiry date, and no future payment will be taken automatically.",
    data: { cancellation: candidate.plan.cancellation },
  });
});

export const reconcileCandidatePayment = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id });
  if (!transaction) throw new ApiError(404, "Payment transaction not found.");
  if (transaction.status === "paid") return res.json({ success: true, message: "Payment is already reconciled." });
  const gateway = await getCcavenueOrderStatus({ orderId: transaction.providerSessionId });
  const amountMatches = Math.round(Number(gateway.order_amt || 0) * 100) === transaction.amount;
  const currencyMatches = String(gateway.order_currncy || gateway.order_currency || "").toLowerCase() === transaction.currency;
  if (String(gateway.order_no || "") !== transaction.providerSessionId || String(gateway.order_status || "").toLowerCase() !== "successful" || !amountMatches || !currencyMatches) throw new ApiError(409, "The payment gateway does not report this order as successfully paid.");
  const activated = await activateCandidatePlanFromTransaction(transaction, { order_status: "Success", tracking_id: gateway.reference_no || gateway.tracking_id, bank_ref_no: gateway.bank_ref_no });
  if (activated?.status !== "paid") throw new ApiError(409, "Payment activation is already in progress. Please refresh shortly.");
  res.json({ success: true, message: "Payment reconciled and candidate plan activated." });
});

export const handleCandidateCcavenueReturn = asyncHandler(async (req, res) => {
  let response;
  try { const gateway = getCcavenueConfig(); response = decryptCcavenueResponse(req.body?.encResp, gateway.workingKey, gateway.encryptionVersion); }
  catch { return res.redirect(303, `${clientUrl()}/candidate/payment-result?payment=failed&reason=invalid_response&embedded=1`); }
  const id = clean(response.order_id, 40);
  const transaction = await CandidateTransaction.findOne({ provider: "ccavenue", providerSessionId: id });
  if (!transaction) return res.redirect(303, `${clientUrl()}/candidate/payment-result?payment=failed&reason=invalid_order&embedded=1`);
  const amountMatches = Math.round(Number(response.amount || 0) * 100) === transaction.amount;
  const currencyMatches = String(response.currency || "").toLowerCase() === transaction.currency;
  const metadataMatches = response.merchant_param1 === "candidate_plan" && response.merchant_param2 === transaction.planKey && response.merchant_param3 === String(transaction.user) && response.merchant_param4 === String(transaction.candidate) && response.merchant_param5 === transaction.billingCycle;
  if (String(response.order_status || "").toLowerCase() === "success" && amountMatches && currencyMatches && metadataMatches) {
    if (transaction.status !== "paid") await activateCandidatePlanFromTransaction(transaction, response);
    return res.redirect(303, `${clientUrl()}/candidate/payment-result?payment=success&order_id=${encodeURIComponent(id)}&embedded=1`);
  }
  const status = String(response.order_status || "").toLowerCase() === "aborted" ? "cancelled" : "failed";
  await CandidateTransaction.updateOne({ _id: transaction._id, status: { $in: ["created", "failed", "cancelled"] } }, { $set: { status, "metadata.validation": { amountMatches, currencyMatches, metadataMatches } } });
  return res.redirect(303, `${clientUrl()}/candidate/payment-result?payment=${status}&order_id=${encodeURIComponent(id)}&embedded=1`);
});
