import cron from "node-cron";
import Candidate from "../models/Candidate.js";
import { createNotification } from "./createNotification.js";
import { sendEmailSafely } from "./sendEmail.js";
import { candidatePlanRenewalEmail } from "./emailTemplates.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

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

    return { skipped: false, reminders, reconciled };
  } finally { running = false; }
};

export const startCandidatePlanOperations = () => {
  const enabled = process.env.CANDIDATE_PLAN_OPERATIONS_ENABLED !== "false";
  const schedule = process.env.CANDIDATE_PLAN_OPERATIONS_CRON || "15 9 * * *";
  registerWorker("candidate-plan-operations", { enabled, schedule, staleAfterMs: 26 * 60 * 60 * 1000 });
  if (task || !enabled) return task;
  task = cron.schedule(schedule, () => runTrackedWorker("candidate-plan-operations", () => runCandidatePlanOperations()).catch((error) => console.error("Candidate plan operations failed:", error.message)));
  return task;
};

export const stopCandidatePlanOperations = () => { if (task) task.stop(); task = null; markWorkerStopped("candidate-plan-operations"); };
