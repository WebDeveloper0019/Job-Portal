import cron from "node-cron";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import PaymentReconciliationAlert from "../models/PaymentReconciliationAlert.js";
import { getCcavenueOrderStatus } from "./ccavenue.js";
import { activateCandidatePlanFromTransaction } from "../controllers/candidateBillingController.js";
import { activateRecruiterPlanFromTransaction } from "../controllers/recruiterBillingController.js";

let task;
let running = false;

const staleProcessingMs = 5 * 60_000;
const staleLeaseMs = 10 * 60_000;
const checkoutExpiryMs = 24 * 60 * 60_000;

export const buildPaymentReconciliationFilter = (now = new Date()) => ({
  createdAt: { $lte: new Date(now.getTime() - 15 * 60_000) },
  $and: [
    {
      $or: [
        { status: { $in: ["created", "failed"] } },
        {
          status: "processing",
          processingAt: { $lt: new Date(now.getTime() - staleProcessingMs) },
        },
      ],
    },
    {
      $or: [
        { "metadata.reconciliation.nextAttemptAt": { $exists: false } },
        { "metadata.reconciliation.nextAttemptAt": { $lte: now } },
      ],
    },
    {
      $or: [
        { "metadata.reconciliation.lockedAt": { $exists: false } },
        {
          "metadata.reconciliation.lockedAt": {
            $lt: new Date(now.getTime() - staleLeaseMs),
          },
        },
      ],
    },
  ],
});

export const paymentStatusMatchesTransaction = (gateway, transaction) =>
  String(gateway?.order_status || "").toLowerCase() === "successful" &&
  String(gateway?.order_no || "") === String(transaction.providerSessionId) &&
  Math.round(Number(gateway?.order_amt || 0) * 100) === Number(transaction.amount) &&
  String(gateway?.order_currncy || gateway?.order_currency || "")
    .trim()
    .toLowerCase() === String(transaction.currency || "").trim().toLowerCase();

export const nextPaymentReconciliationAt = (attempts, now = new Date()) =>
  new Date(
    now.getTime() + Math.min(6 * 60, 2 ** Math.min(Math.max(attempts, 1), 9)) * 60_000
  );

const upsertAlert = async ({ accountType, transaction, attempts, message, severity }) =>
  PaymentReconciliationAlert.findOneAndUpdate(
    { accountType, transactionId: transaction._id },
    {
      $set: {
        providerSessionId: transaction.providerSessionId,
        status: "open",
        severity,
        attempts,
        message: String(message || "Payment reconciliation failed.").slice(0, 1000),
        lastSeenAt: new Date(),
      },
      $setOnInsert: { firstSeenAt: new Date() },
      $unset: { resolvedAt: "" },
    },
    { upsert: true, returnDocument: "after" }
  );

const resolveAlert = (accountType, transactionId) =>
  PaymentReconciliationAlert.updateOne(
    { accountType, transactionId, status: "open" },
    { $set: { status: "resolved", resolvedAt: new Date() } }
  );

const reconcileModel = async ({
  accountType,
  Model,
  activate,
  now,
  limit,
  orderStatus,
}) => {
  const candidates = await Model.find(buildPaymentReconciliationFilter(now))
    .select("_id")
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();
  let checked = 0;
  let activated = 0;
  let alerted = 0;

  for (const item of candidates) {
    const claimed = await Model.findOneAndUpdate(
      { _id: item._id, ...buildPaymentReconciliationFilter(now) },
      {
        $set: {
          "metadata.reconciliation.lockedAt": now,
          "metadata.reconciliation.lastAttemptAt": now,
        },
        $inc: { "metadata.reconciliation.attempts": 1 },
      },
      { returnDocument: "after" }
    );
    if (!claimed) continue;
    checked += 1;
    const attempts = Number(claimed.metadata?.reconciliation?.attempts || 1);

    try {
      const gateway = await orderStatus({ orderId: claimed.providerSessionId });
      const gatewaySuccessful =
        String(gateway?.order_status || "").toLowerCase() === "successful";
      if (gatewaySuccessful && !paymentStatusMatchesTransaction(gateway, claimed)) {
        const message = "CCAvenue reports success but the order, amount, or currency does not match the local transaction.";
        await upsertAlert({ accountType, transaction: claimed, attempts, message, severity: "critical" });
        alerted += 1;
        await Model.updateOne(
          { _id: claimed._id, status: { $ne: "paid" } },
          {
            $set: {
              "metadata.reconciliation.nextAttemptAt": nextPaymentReconciliationAt(attempts, now),
              "metadata.reconciliation.lastError": message,
            },
            $unset: { "metadata.reconciliation.lockedAt": "" },
          }
        );
        continue;
      }

      if (!gatewaySuccessful) {
        const message = `CCAvenue order status is ${String(gateway?.order_status || "unknown").slice(0, 80)}.`;
        const checkoutExpired =
          new Date(claimed.createdAt).getTime() <= now.getTime() - checkoutExpiryMs;
        if (checkoutExpired) {
          await Model.updateOne(
            { _id: claimed._id, status: { $ne: "paid" } },
            {
              $set: {
                status: "expired",
                "metadata.reconciliation.expiredAt": now,
                "metadata.reconciliation.lastGatewayStatus": String(gateway?.order_status || "unknown").slice(0, 80),
              },
              $unset: {
                "metadata.reconciliation.lockedAt": "",
                "metadata.reconciliation.nextAttemptAt": "",
              },
            }
          );
          await resolveAlert(accountType, claimed._id);
          continue;
        }
        if (attempts >= 12) {
          await upsertAlert({ accountType, transaction: claimed, attempts, message, severity: "warning" });
          alerted += 1;
        }
        await Model.updateOne(
          { _id: claimed._id, status: { $ne: "paid" } },
          {
            $set: {
              "metadata.reconciliation.nextAttemptAt": nextPaymentReconciliationAt(attempts, now),
              "metadata.reconciliation.lastGatewayStatus": String(gateway?.order_status || "unknown").slice(0, 80),
            },
            $unset: { "metadata.reconciliation.lockedAt": "" },
          }
        );
        continue;
      }

      const paid = await activate(claimed, {
        order_status: "Success",
        tracking_id: gateway.reference_no || gateway.tracking_id,
        bank_ref_no: gateway.bank_ref_no,
      });
      if (paid?.status === "paid") {
        activated += 1;
        await resolveAlert(accountType, claimed._id);
        await Model.updateOne(
          { _id: claimed._id },
          {
            $set: { "metadata.reconciliation.reconciledAt": new Date() },
            $unset: {
              "metadata.reconciliation.lockedAt": "",
              "metadata.reconciliation.lastError": "",
              "metadata.reconciliation.nextAttemptAt": "",
            },
          }
        );
      }
    } catch (error) {
      const message = String(error?.message || "Payment reconciliation failed.").slice(0, 1000);
      await Model.updateOne(
        { _id: claimed._id, status: { $ne: "paid" } },
        {
          $set: {
            "metadata.reconciliation.nextAttemptAt": nextPaymentReconciliationAt(attempts, now),
            "metadata.reconciliation.lastError": message,
          },
          $unset: { "metadata.reconciliation.lockedAt": "" },
        }
      );
      if (attempts >= 3) {
        await upsertAlert({ accountType, transaction: claimed, attempts, message, severity: attempts >= 8 ? "critical" : "warning" });
        alerted += 1;
      }
    }
  }

  return { checked, activated, alerted };
};

export const runPaymentReconciliation = async ({
  now = new Date(),
  limit = 50,
  orderStatus = getCcavenueOrderStatus,
} = {}) => {
  if (running) return { skipped: true };
  running = true;
  try {
    const candidate = await reconcileModel({ accountType: "candidate", Model: CandidateTransaction, activate: activateCandidatePlanFromTransaction, now, limit, orderStatus });
    const recruiter = await reconcileModel({ accountType: "recruiter", Model: RecruiterTransaction, activate: activateRecruiterPlanFromTransaction, now, limit, orderStatus });
    return { skipped: false, candidate, recruiter };
  } finally {
    running = false;
  }
};

export const startPaymentReconciliation = () => {
  const enabled = process.env.PAYMENT_RECONCILIATION_ENABLED !== "false";
  const schedule = process.env.PAYMENT_RECONCILIATION_CRON || "*/5 * * * *";
  registerWorker("payment-reconciliation", { enabled, schedule, critical: true, staleAfterMs: 20 * 60_000 });
  if (task || !enabled) return task;
  task = cron.schedule(schedule, () =>
    runTrackedWorker("payment-reconciliation", () => runPaymentReconciliation()).catch((error) =>
      console.error("Payment reconciliation sweep failed:", error.message)
    )
  );
  return task;
};

export const stopPaymentReconciliation = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("payment-reconciliation");
};
