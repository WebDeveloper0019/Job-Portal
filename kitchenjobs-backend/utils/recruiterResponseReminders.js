import cron from "node-cron";
import Application from "../models/Application.js";
import { createNotification } from "./createNotification.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

const DEFAULT_CRON = "17 * * * *";
let reminderTask = null;
let sweepInProgress = false;

const reminderDefinitions = [
  { hours: 48, field: "responseTracking.reminder48SentAt", label: "48 hours" },
  { hours: 24, field: "responseTracking.reminder24SentAt", label: "24 hours" },
];

export const runRecruiterResponseReminderSweep = async ({ now = new Date(), limit = 100 } = {}) => {
  if (sweepInProgress) return { scanned: 0, sent: 0, skipped: true };
  sweepInProgress = true;
  let scanned = 0;
  let sent = 0;

  try {
    for (const definition of reminderDefinitions) {
      const cutoff = new Date(now.getTime() - definition.hours * 3_600_000);
      const applications = await Application.find({
        status: "applied",
        recruiter: { $exists: true },
        appliedAt: { $lte: cutoff },
        [definition.field]: { $exists: false },
      })
        .select("recruiter jobSnapshot appliedAt responseTracking")
        .sort({ appliedAt: 1, _id: 1 })
        .limit(limit)
        .lean();

      scanned += applications.length;
      for (const application of applications) {
        const reminderSet = { [definition.field]: now };
        if (definition.hours === 48) reminderSet["responseTracking.reminder24SentAt"] = now;
        const claim = await Application.updateOne(
          { _id: application._id, status: "applied", [definition.field]: { $exists: false } },
          { $set: reminderSet }
        );
        if (!claim.modifiedCount) continue;

        await createNotification({
          recipient: application.recruiter,
          type: "application_received",
          title: "Application needs your attention",
          message: `${application.jobSnapshot?.title || "A job"} has an application waiting for ${definition.label}. Review it when you can.`,
          entityType: "application",
          entityId: application._id,
          actionUrl: "/recruiter/dashboard",
          eventCode: definition.hours === 48 ? "APPLICATION_WAITING_48H" : "APPLICATION_WAITING_24H",
          eventData: { jobTitle: application.jobSnapshot?.title },
        });
        sent += 1;
      }
    }

    return { scanned, sent, skipped: false };
  } finally {
    sweepInProgress = false;
  }
};
export const startRecruiterResponseReminders = () => {
  if (reminderTask) return reminderTask;
  const enabled = process.env.RECRUITER_RESPONSE_REMINDERS_ENABLED !== "false";
  const schedule = process.env.RECRUITER_RESPONSE_REMINDER_CRON || DEFAULT_CRON;
  registerWorker("recruiter-response-reminders", {
    enabled,
    schedule,
    critical: false,
    staleAfterMs: 3 * 60 * 60_000,
  });
  if (!enabled) return null;

  reminderTask = cron.schedule(schedule, () => {
    runTrackedWorker("recruiter-response-reminders", () => runRecruiterResponseReminderSweep())
      .catch((error) => console.error("Recruiter response reminder sweep failed:", error.message));
  });
  return reminderTask;
};

export const stopRecruiterResponseReminders = () => {
  if (!reminderTask) return;
  reminderTask.stop();
  reminderTask = null;
  markWorkerStopped("recruiter-response-reminders");
};

