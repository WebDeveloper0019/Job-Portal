import crypto from "crypto";
import Recruiter from "../models/Recruiter.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  decryptCcavenueResponse,
  encryptCcavenueRequest,
  getCcavenueConfig,
} from "../utils/ccavenue.js";
import {
  buildRecruiterPlanSnapshot,
  getRecruiterBillingPlan,
  normalizeRecruiterPlanKey,
} from "../utils/recruiterPlans.js";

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

  return {
    redirectUrl: callbackUrl,
    cancelUrl: callbackUrl,
  };
};

const createCcavenueOrderId = () =>
  `KJR${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

const formatAmountInRupees = (amountInPaise) =>
  (Number(amountInPaise || 0) / 100).toFixed(2);

const sanitizeText = (value, maxLength = 500) =>
  String(value || "").trim().slice(0, maxLength);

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

const buildInvoicePayload = ({ transaction, recruiter, user }) => {
  const invoiceNumber = transaction.invoice?.number || buildInvoiceNumber(transaction);
  const paidAt = transaction.paidAt || transaction.createdAt;

  return {
    invoiceNumber,
    transactionId: transaction._id,
    orderId: transaction.providerSessionId,
    paymentReference: transaction.providerPaymentIntentId || "",
    issueDate: paidAt,
    dueDate: paidAt,
    paymentStatus: transaction.status,
    provider: transaction.provider,
    plan: {
      key: transaction.planKey,
      name: transaction.planName,
    },
    amount: transaction.amount,
    currency: transaction.currency,
    billTo: {
      name: recruiter?.companyName || user?.name || "Recruiter",
      email: user?.email || recruiter?.contactPerson?.email || "",
      phone: user?.phone || recruiter?.contactPerson?.phone || "",
      address: recruiter?.address || {},
      gst: recruiter?.verification?.registrationNumber || "",
    },
    billFrom: {
      name: "BRAND COEUS c/o Rajeev Goyal",
      address: "199-A East Azad Nagar, Street No-10, Delhi 110051, India",
      gst: "07AKJPG8100A3ZQ",
      email: "support@kitchenjobs.in",
    },
    notes:
      "This is a system-generated invoice for KitchenJobs.in recruiter services.",
  };
};

const formatBillingTransaction = (transaction) => ({
  id: transaction._id,
  planKey: transaction.planKey,
  planName: transaction.planName,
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
  refundEligible: transaction.status === "paid" && isRefundWindowOpen(transaction),
});

const activateRecruiterPlanFromTransaction = async (transaction, metadata = {}) => {
  const planKey = normalizeRecruiterPlanKey(transaction.planKey);
  const userId = transaction.user;
  const recruiterId = transaction.recruiter;
  const billingPlan = getRecruiterBillingPlan(planKey);

  if (!billingPlan || !userId || !recruiterId) {
    throw new ApiError(400, "Payment transaction metadata is invalid.");
  }

  const planSnapshot = buildRecruiterPlanSnapshot(planKey);
  planSnapshot.sourceTransactionId = transaction._id;

  // Prevent duplicate or concurrent CCAvenue callbacks from resetting used credits.
  await Recruiter.updateOne(
    {
      _id: recruiterId,
      user: userId,
      "plan.sourceTransactionId": { $ne: transaction._id },
    },
    {
      $set: {
        plan: planSnapshot,
      },
    }
  );

  const updatedTransaction = await RecruiterTransaction.findOneAndUpdate(
    {
      _id: transaction._id,
    },
    {
      $set: {
        providerPaymentIntentId:
          metadata.tracking_id || metadata.bank_ref_no || metadata.order_id,
        status: "paid",
        paidAt: transaction.paidAt || new Date(),
        invoice: {
          number: transaction.invoice?.number || buildInvoiceNumber(transaction),
          generatedAt: transaction.invoice?.generatedAt || new Date(),
        },
        metadata: {
          ...(transaction.metadata || {}),
          ccavenueResponse: getSafeCcavenueMetadata(metadata),
        },
      },
    },
    { new: true }
  );

  return updatedTransaction;
};

export const createRecruiterCheckoutSession = asyncHandler(async (req, res) => {
  const planKey = normalizeRecruiterPlanKey(req.body?.planKey);
  const billingPlan = getRecruiterBillingPlan(planKey);

  if (!billingPlan) {
    throw new ApiError(400, "Choose a valid recruiter plan.");
  }

  const recruiter = await Recruiter.findOne({ user: req.user._id });
  if (!recruiter) {
    throw new ApiError(
      400,
      "Complete your recruiter company profile before buying a plan."
    );
  }

  const ccavenue = getCcavenueConfig();
  const { redirectUrl, cancelUrl } = buildCcavenueReturnUrls();
  const orderId = createCcavenueOrderId();

  const requestPayload = {
    tid: orderId,
    merchant_id: ccavenue.merchantId,
    order_id: orderId,
    currency: "INR",
    amount: formatAmountInRupees(billingPlan.amountInPaise),
    redirect_url: redirectUrl,
    cancel_url: cancelUrl,
    language: "EN",
    billing_name: req.user.name || recruiter.contactPerson?.name || "Recruiter",
    billing_email: req.user.email || recruiter.contactPerson?.email || "",
    billing_tel: req.user.phone || recruiter.contactPerson?.phone || "",
    merchant_param1: "recruiter_plan",
    merchant_param2: planKey,
    merchant_param3: String(req.user._id),
    merchant_param4: String(recruiter._id),
  };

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
        planName: billingPlan.name,
        amount: billingPlan.amountInPaise,
        currency: billingPlan.currency,
        provider: "ccavenue",
        providerSessionId: orderId,
        status: "created",
        metadata: {
          request: {
            orderId,
            amount: requestPayload.amount,
            currency: requestPayload.currency,
            planKey,
            redirectUrl,
          },
        },
      },
    },
    { upsert: true }
  );

  const encRequest = encryptCcavenueRequest(requestPayload, ccavenue.workingKey);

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
    throw new ApiError(
      409,
      "Payment is not confirmed yet. Please wait a few seconds and refresh."
    );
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
  const recruiter = await Recruiter.findOne({ user: req.user._id }).select("_id");
  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }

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

  const transaction = await RecruiterTransaction.findOne({
    _id: req.params.transactionId,
    user: req.user._id,
    recruiter: recruiter._id,
  }).lean();

  if (!transaction) {
    throw new ApiError(404, "Invoice not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      invoice: buildInvoicePayload({
        transaction,
        recruiter,
        user: recruiter.user,
      }),
    },
  });
});

export const requestRecruiterTransactionRefund = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findOne({ user: req.user._id }).select("_id");
  if (!recruiter) {
    throw new ApiError(400, "Complete your recruiter company profile first.");
  }

  const transaction = await RecruiterTransaction.findOne({
    _id: req.params.transactionId,
    user: req.user._id,
    recruiter: recruiter._id,
  });

  if (!transaction) {
    throw new ApiError(404, "Payment transaction not found.");
  }

  if (transaction.status !== "paid") {
    throw new ApiError(400, "Only paid transactions can be submitted for refund review.");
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

  recruiter.plan.cancellation = {
    status: "requested",
    reason: sanitizeText(req.body?.reason || "Cancellation requested by recruiter.", 500),
    requestedAt: new Date(),
  };
  await recruiter.save();

  res.status(200).json({
    success: true,
    message: "Cancellation request submitted successfully.",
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
      ccavenue.workingKey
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
    responsePayload.merchant_param1 === "recruiter_plan" &&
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
    { _id: transaction._id, status: { $ne: "paid" } },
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
