import Stripe from "stripe";
import Recruiter from "../models/Recruiter.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import {
  buildRecruiterPlanSnapshot,
  getRecruiterBillingPlan,
  normalizeRecruiterPlanKey,
} from "../utils/recruiterPlans.js";

const getStripeClient = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new ApiError(
      503,
      "Payment checkout is not configured yet. Please contact support."
    );
  }

  return new Stripe(process.env.STRIPE_SECRET_KEY);
};

const getClientUrl = () =>
  String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

const buildCheckoutUrls = () => {
  const clientUrl = getClientUrl();
  return {
    successUrl:
      process.env.RECRUITER_BILLING_SUCCESS_URL ||
      `${clientUrl}/recruiter/billing?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl:
      process.env.RECRUITER_BILLING_CANCEL_URL ||
      `${clientUrl}/recruiter/billing?payment=cancelled`,
  };
};

const activateRecruiterPlanFromSession = async (session) => {
  const planKey = normalizeRecruiterPlanKey(session.metadata?.planKey);
  const userId = session.metadata?.userId;
  const recruiterId = session.metadata?.recruiterId;
  const billingPlan = getRecruiterBillingPlan(planKey);

  if (!billingPlan || !userId || !recruiterId) {
    throw new ApiError(400, "Payment session metadata is invalid.");
  }

  const planSnapshot = buildRecruiterPlanSnapshot(planKey);

  const transaction = await RecruiterTransaction.findOneAndUpdate(
    {
      provider: "stripe",
      providerSessionId: session.id,
    },
    {
      $setOnInsert: {
        user: userId,
        recruiter: recruiterId,
        planKey,
        planName: billingPlan.name,
        amount: billingPlan.amountInPaise,
        currency: billingPlan.currency,
        provider: "stripe",
        providerSessionId: session.id,
        metadata: session.metadata || {},
      },
      $set: {
        providerPaymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id,
        status: "paid",
        paidAt: new Date(),
      },
    },
    { new: true, upsert: true }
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

  return transaction;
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

  const stripe = getStripeClient();
  const { successUrl, cancelUrl } = buildCheckoutUrls();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: req.user.email,
    client_reference_id: String(recruiter._id),
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      type: "recruiter_plan",
      planKey,
      userId: String(req.user._id),
      recruiterId: String(recruiter._id),
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: billingPlan.currency,
          unit_amount: billingPlan.amountInPaise,
          product_data: {
            name: `KitchenJobs ${billingPlan.name} Recruiter Plan`,
            description: "Recruiter job posting credits, interviews and hiring tools.",
          },
        },
      },
    ],
  });

  await RecruiterTransaction.findOneAndUpdate(
    {
      provider: "stripe",
      providerSessionId: session.id,
    },
    {
      $setOnInsert: {
        user: req.user._id,
        recruiter: recruiter._id,
        planKey,
        planName: billingPlan.name,
        amount: billingPlan.amountInPaise,
        currency: billingPlan.currency,
        provider: "stripe",
        providerSessionId: session.id,
        status: "created",
        metadata: session.metadata || {},
      },
    },
    { upsert: true }
  );

  res.status(200).json({
    success: true,
    data: {
      id: session.id,
      url: session.url,
    },
  });
});

export const confirmRecruiterCheckoutSession = asyncHandler(async (req, res) => {
  const sessionId = String(req.body?.sessionId || "").trim();

  if (!sessionId || !sessionId.startsWith("cs_")) {
    throw new ApiError(400, "Payment session is invalid.");
  }

  const stripe = getStripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.metadata?.type !== "recruiter_plan") {
    throw new ApiError(400, "Payment session is not a recruiter plan checkout.");
  }

  if (String(session.metadata?.userId) !== String(req.user._id)) {
    throw new ApiError(403, "This payment session does not belong to your account.");
  }

  if (session.payment_status !== "paid" && session.status !== "complete") {
    throw new ApiError(
      409,
      "Payment is not confirmed yet. Please wait a few seconds and refresh."
    );
  }

  const transaction = await activateRecruiterPlanFromSession(session);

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

export const handleRecruiterBillingWebhook = asyncHandler(async (req, res) => {
  const stripe = getStripeClient();
  const signature = req.headers["stripe-signature"];
  let event;

  if (process.env.STRIPE_WEBHOOK_SECRET) {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } else {
    if (process.env.NODE_ENV === "production") {
      throw new ApiError(503, "Payment webhook is not configured.");
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : req.body;
    event = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
  }

  if (event.type === "checkout.session.completed") {
    await activateRecruiterPlanFromSession(event.data.object);
  }

  if (event.type === "checkout.session.expired") {
    await RecruiterTransaction.updateOne(
      {
        provider: "stripe",
        providerSessionId: event.data.object.id,
        status: "created",
      },
      { $set: { status: "cancelled" } }
    );
  }

  res.status(200).json({ received: true });
});
