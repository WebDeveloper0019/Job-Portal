import cron from "node-cron";
import Candidate from "../models/Candidate.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import { createNotification } from "./createNotification.js";
import { sendEmailSafely } from "./sendEmail.js";
import { candidatePlanRenewalEmail } from "./emailTemplates.js";
import { getCcavenueOrderStatus } from "./ccavenue.js";
import { activateCandidatePlanFromTransaction } from "../controllers/candidateBillingController.js";

let task = null;
let running = false;

export const runCandidatePlanOperations = async ({ now = new Date(), limit = 100 } = {}) => {
  if (running) return { skipped: true, reminders: 0, reconciled: 0 };
  running = true;
  let reminders = 0;
  let reconciled = 0;
  try {
    const reminderEnd = new Date(now.getTime() + 7 * 86400000);
    const candidates = await Candidate.find({ "plan.name": { $in: ["pro", "premium"] }, "plan.expiresAt": { $gt: now, $lte: reminderEnd }, $or: [{ "plan.renewalReminderSentAt": { $exists: false } }, { "plan.renewalReminderSentAt": null }] }).populate("user", "name email").limit(limit);
    for (const candidate of candidates) {
      const claim = await Candidate.updateOne({ _id: candidate._id, $or: [{ "plan.renewalReminderSentAt": { $exists: false } }, { "plan.renewalReminderSentAt": null }] }, { $set: { "plan.renewalReminderSentAt": now } });
      if (!claim.modifiedCount) continue;
      const plansUrl = process.env.CLIENT_URL ? `${String(process.env.CLIENT_URL).replace(/\/$/, "")}/candidate/plans` : undefined;
      await createNotification({ recipient: candidate.user?._id, type: "plan_expiry", title: "Candidate plan expires soon", message: `Your ${candidate.plan.name} plan expires soon. Review renewal options to keep paid features.`, entityType: "candidate", entityId: candidate._id, actionUrl: "/candidate/plans" });
      await sendEmailSafely({ to: candidate.user?.email, subject: `Your KitchenJobs ${candidate.plan.name} plan expires soon`, html: candidatePlanRenewalEmail({ name: candidate.user?.name, planName: candidate.plan.name, expiresAt: candidate.plan.expiresAt, plansUrl }), tags: [{ name: "category", value: "candidate_plan_renewal" }] }, "candidate plan renewal reminder");
      reminders += 1;
    }

    if (process.env.CANDIDATE_PAYMENT_RECONCILIATION_ENABLED !== "false") {
      const pending = await CandidateTransaction.find({ status: "created", createdAt: { $gte: new Date(now.getTime() - 3 * 86400000), $lte: new Date(now.getTime() - 15 * 60000) } }).sort({ createdAt: 1 }).limit(Math.min(limit, 50));
      for (const transaction of pending) {
        try {
          const gateway = await getCcavenueOrderStatus({ orderId: transaction.providerSessionId });
          const paid = String(gateway.order_status || "").toLowerCase() === "successful" && String(gateway.order_no || "") === transaction.providerSessionId && Math.round(Number(gateway.order_amt || 0) * 100) === transaction.amount;
          if (paid) { await activateCandidatePlanFromTransaction(transaction, { order_status: "Success", tracking_id: gateway.reference_no || gateway.tracking_id, bank_ref_no: gateway.bank_ref_no }); reconciled += 1; }
        } catch { /* Retry during the next sweep while the transaction remains pending. */ }
      }
    }
    return { skipped: false, reminders, reconciled };
  } finally { running = false; }
};

export const startCandidatePlanOperations = () => {
  if (task || process.env.CANDIDATE_PLAN_OPERATIONS_ENABLED === "false") return task;
  task = cron.schedule(process.env.CANDIDATE_PLAN_OPERATIONS_CRON || "15 9 * * *", () => runCandidatePlanOperations().catch((error) => console.error("Candidate plan operations failed:", error.message)));
  return task;
};

export const stopCandidatePlanOperations = () => { if (task) task.stop(); task = null; };
