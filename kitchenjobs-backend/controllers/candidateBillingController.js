import crypto from "crypto";
import Candidate from "../models/Candidate.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { CANDIDATE_PLAN_CATALOG, getActiveCandidatePlan, quoteCandidatePlan } from "../utils/candidatePlans.js";
import { decryptCcavenueResponse, encryptCcavenueRequest, getCcavenueConfig, getCcavenueOrderStatus, validateCcavenueCheckoutPayload } from "../utils/ccavenue.js";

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

const publicCatalog = () => Object.values(CANDIDATE_PLAN_CATALOG).map((plan) => ({ ...plan }));

export const getCandidatePlans = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id }).lean();
  res.json({ success: true, data: { plans: publicCatalog(), currentPlan: getActiveCandidatePlan(candidate?.plan) } });
});

export const getCandidateBillingTransactions = asyncHandler(async (req, res) => {
  const transactions = await CandidateTransaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, data: { transactions: transactions.map((item) => ({ id: item._id, planKey: item.planKey, planName: item.planName, billingCycle: item.billingCycle, amount: item.amount, currency: item.currency, status: item.status, orderId: item.providerSessionId, paidAt: item.paidAt, createdAt: item.createdAt, invoiceNumber: item.invoice?.number, refund: item.refund, refundEligible: item.status === "paid" && refundOpen(item) })) } });
});

export const createCandidateCheckout = asyncHandler(async (req, res) => {
  const quote = quoteCandidatePlan(req.body?.planKey, req.body?.billingCycle);
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(400, "Complete your candidate profile before buying a plan.");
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
  const payload = validateCcavenueCheckoutPayload({
    tid: tid(), merchant_id: gateway.merchantId, order_id: id, currency: "INR",
    amount: (quote.amount / 100).toFixed(2), redirect_url: callbackUrl, cancel_url: callbackUrl, language: "EN",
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
  await CandidateTransaction.create({ user: req.user._id, candidate: candidate._id, planKey: quote.key, planName: quote.name, billingCycle: quote.billingCycle, amount: quote.amount, currency: quote.currency, providerSessionId: id, metadata: { request: { orderId: id, planKey: quote.key, billingCycle: quote.billingCycle, amount: quote.amount, billing, checkoutMode } } });
  res.json({ success: true, data: { provider: "ccavenue", orderId: id, checkoutMode, iframeUrl: iframeUrl?.toString(), url: gateway.paymentUrl, method: "POST", fields: { encRequest, access_code: gateway.accessCode } } });
});

export const activateCandidatePlanFromTransaction = async (transaction, response) => {
  const days = transaction.billingCycle === "yearly" ? 365 : 30;
  const paidAt = new Date();
  await Candidate.updateOne(
    { _id: transaction.candidate, user: transaction.user, "plan.sourceTransactionId": { $ne: transaction._id } },
    { $set: { plan: { name: transaction.planKey, billingCycle: transaction.billingCycle, startedAt: paidAt, expiresAt: new Date(paidAt.getTime() + days * 86400000), sourceTransactionId: transaction._id } } }
  );
  await CandidateTransaction.updateOne({ _id: transaction._id, status: { $ne: "paid" } }, { $set: { status: "paid", paidAt, providerPaymentIntentId: clean(response.tracking_id || response.bank_ref_no, 120), invoice: { number: invoiceNumber({ ...transaction.toObject(), paidAt }), generatedAt: paidAt }, "metadata.response": { orderStatus: clean(response.order_status, 40), trackingId: clean(response.tracking_id, 120), bankReference: clean(response.bank_ref_no, 120) } } });
};

export const getCandidateInvoice = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id }).lean();
  if (!transaction || transaction.status === "created") throw new ApiError(404, "Invoice not found.");
  res.json({ success: true, data: { invoice: { invoiceNumber: transaction.invoice?.number || invoiceNumber(transaction), transactionId: transaction._id, orderId: transaction.providerSessionId, paymentReference: transaction.providerPaymentIntentId || "", issueDate: transaction.paidAt || transaction.createdAt, paymentStatus: transaction.status, plan: { key: transaction.planKey, name: transaction.planName, billingCycle: transaction.billingCycle }, amount: transaction.amount, currency: transaction.currency, billTo: { name: req.user.name || "Candidate", email: req.user.email || "", phone: req.user.phone || "" }, billFrom: { name: "KitchenJobs.in", email: "support@kitchenjobs.in" } } } });
});

export const requestCandidateRefund = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id });
  if (!transaction) throw new ApiError(404, "Payment transaction not found.");
  if (transaction.status !== "paid" || !refundOpen(transaction)) throw new ApiError(400, "Refund requests are available for paid transactions within 7 days of payment.");
  transaction.status = "refund_requested";
  transaction.refund = { requestedAt: new Date(), requestedBy: req.user._id, reason: clean(req.body?.reason || "Refund requested by candidate.", 500) };
  await transaction.save();
  res.json({ success: true, message: "Refund request submitted for admin review." });
});

export const requestCandidateCancellation = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ user: req.user._id });
  if (!candidate) throw new ApiError(404, "Candidate profile not found.");
  if (getActiveCandidatePlan(candidate.plan).key === "free") throw new ApiError(400, "There is no paid candidate plan to cancel.");
  candidate.plan.cancellation = { status: "requested", reason: clean(req.body?.reason || "Cancellation requested by candidate.", 500), requestedAt: new Date() };
  await candidate.save();
  res.json({ success: true, message: "Cancellation recorded. Your plan remains active until its expiry date.", data: { cancellation: candidate.plan.cancellation } });
});

export const reconcileCandidatePayment = asyncHandler(async (req, res) => {
  const transaction = await CandidateTransaction.findOne({ _id: req.params.transactionId, user: req.user._id });
  if (!transaction) throw new ApiError(404, "Payment transaction not found.");
  if (transaction.status === "paid") return res.json({ success: true, message: "Payment is already reconciled." });
  const gateway = await getCcavenueOrderStatus({ orderId: transaction.providerSessionId });
  const amountMatches = Math.round(Number(gateway.order_amt || 0) * 100) === transaction.amount;
  if (String(gateway.order_no || "") !== transaction.providerSessionId || String(gateway.order_status || "").toLowerCase() !== "successful" || !amountMatches) throw new ApiError(409, "The payment gateway does not report this order as successfully paid.");
  await activateCandidatePlanFromTransaction(transaction, { order_status: "Success", tracking_id: gateway.reference_no || gateway.tracking_id, bank_ref_no: gateway.bank_ref_no });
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
  await CandidateTransaction.updateOne({ _id: transaction._id, status: { $ne: "paid" } }, { $set: { status, "metadata.validation": { amountMatches, currencyMatches, metadataMatches } } });
  return res.redirect(303, `${clientUrl()}/candidate/payment-result?payment=${status}&order_id=${encodeURIComponent(id)}&embedded=1`);
});
