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

const getServerUrl = () =>
  String(
    process.env.SERVER_URL ||
      process.env.API_BASE_URL ||
      process.env.BACKEND_URL ||
      "http://localhost:5000"
  ).replace(/\/+$/, "");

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

const activateRecruiterPlanFromTransaction = async (transaction, metadata = {}) => {
  const planKey = normalizeRecruiterPlanKey(transaction.planKey);
  const userId = transaction.user;
  const recruiterId = transaction.recruiter;
  const billingPlan = getRecruiterBillingPlan(planKey);

  if (!billingPlan || !userId || !recruiterId) {
    throw new ApiError(400, "Payment transaction metadata is invalid.");
  }

  const planSnapshot = buildRecruiterPlanSnapshot(planKey);

  const updatedTransaction = await RecruiterTransaction.findOneAndUpdate(
    {
      _id: transaction._id,
    },
    {
      $set: {
        providerPaymentIntentId:
          metadata.tracking_id || metadata.bank_ref_no || metadata.order_id,
        status: "paid",
        paidAt: new Date(),
        metadata: {
          ...(transaction.metadata || {}),
          ccavenueResponse: metadata,
        },
      },
    },
    { new: true }
  );

  await Recruiter.updateOne(
    {
      _id: recruiterId,
      user: userId,
    },
    {
      $set: {
        plan: planSnapshot,
      },
    }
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
      transactions: transactions.map((transaction) => ({
        id: transaction._id,
        planName: transaction.planName,
        amount: transaction.amount,
        currency: transaction.currency,
        status: transaction.status,
        provider: transaction.provider,
        paidAt: transaction.paidAt,
        createdAt: transaction.createdAt,
      })),
    },
  });
});

export const handleRecruiterCcavenueReturn = asyncHandler(async (req, res) => {
  const clientUrl = getClientUrl();
  const ccavenue = getCcavenueConfig();
  const responsePayload = decryptCcavenueResponse(req.body?.encResp, ccavenue.workingKey);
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

  if (orderStatus.toLowerCase() === "success" && amountMatches) {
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
          ccavenueResponse: responsePayload,
          amountMismatch: !amountMatches,
        },
      },
    }
  );

  return res.redirect(
    303,
    `${clientUrl}/recruiter/billing?payment=${status}&order_id=${encodeURIComponent(orderId)}`
  );
});

export const handleRecruiterBillingWebhook = asyncHandler(async (req, res) => {
  res.status(200).json({ received: true, provider: "ccavenue" });
});
