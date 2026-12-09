import cron from "node-cron";
import Application from "../models/Application.js";
import JobAlert from "../models/JobAlert.js";
import Notification from "../models/Notification.js";
import SupportTicket from "../models/SupportTicket.js";
import {
  claimExpiredAccountDeletion,
  finalizeAccountDeletion,
} from "./accountDeletion.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

let task;
let running = false;

const positiveDays = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

export const runPrivacyOperations = async ({
  now = new Date(),
  limit = 100,
} = {}) => {
  if (running) return { skipped: true, deletedAccounts: 0, anonymizedApplications: 0 };
  running = true;
  let deletedAccounts = 0;
  try {
    for (let index = 0; index < limit; index += 1) {
      const user = await claimExpiredAccountDeletion({ now });
      if (!user) break;
      try {
        if (await finalizeAccountDeletion(user, { now })) deletedAccounts += 1;
      } catch (error) {
        console.error("Account deletion finalization failed:", error.message);
      }
    }

    const applicationDays = positiveDays(
      process.env.APPLICATION_PII_RETENTION_DAYS,
      365
    );
    const applicationCutoff = new Date(
      now.getTime() - applicationDays * 86400000
    );
    const applicationResult = await Application.updateMany(
      {
        status: { $in: ["rejected", "withdrawn"] },
        updatedAt: { $lte: applicationCutoff },
        privacyAnonymizedAt: { $exists: false },
      },
      {
        $set: {
          candidateSnapshot: {
            name: "Former candidate",
            email: "",
            phone: "",
            headline: "",
            currentCity: "",
            totalExperienceMonths: 0,
            skills: [],
          },
          resumeSnapshot: {},
          coverNote: "",
          screeningAnswers: [],
          timeline: [],
          "interview.notes": "",
          "interview.feedback.notes": "",
          "interview.feedback.strengths": "",
          "interview.feedback.concerns": "",
          privacyAnonymizedAt: now,
        },
      }
    );

    const activityDays = positiveDays(
      process.env.USER_ACTIVITY_RETENTION_DAYS,
      180
    );
    const activityCutoff = new Date(now.getTime() - activityDays * 86400000);
    await Promise.all([
      Notification.deleteMany({ createdAt: { $lte: activityCutoff } }),
      JobAlert.deleteMany({
        createdAt: { $lte: activityCutoff },
        status: { $in: ["completed", "cancelled", "failed"] },
      }),
      SupportTicket.updateMany(
        {
          "requesterState.deliveryAvailable": false,
          "retention.legalHold": { $ne: true },
          "retention.anonymizedAt": { $exists: false },
          "retention.anonymizeAt": { $lte: now },
        },
        [
          {
            $set: {
              description: "Support request content removed after the retention period.",
              messages: {
                $map: {
                  input: "$messages",
                  as: "message",
                  in: {
                    $mergeObjects: [
                      "$$message",
                      {
                        body: "Message removed after the retention period.",
                        attachments: [],
                        deliveryError: "",
                      },
                    ],
                  },
                },
              },
              "satisfaction.comment": "",
              "relatedRecord.label": "",
              "retention.anonymizedAt": now,
            },
          },
        ]
      ),
    ]);

    return {
      skipped: false,
      deletedAccounts,
      anonymizedApplications: Number(applicationResult.modifiedCount || 0),
    };
  } finally {
    running = false;
  }
};

export const startPrivacyOperations = () => {
  const enabled = process.env.PRIVACY_OPERATIONS_ENABLED !== "false";
  const schedule = process.env.PRIVACY_OPERATIONS_CRON || "*/15 * * * *";
  registerWorker("privacy-operations", { enabled, schedule, critical: true, staleAfterMs: 45 * 60_000 });
  if (task || !enabled) return task;
  task = cron.schedule(
    schedule,
    () =>
      runTrackedWorker("privacy-operations", () => runPrivacyOperations()).catch((error) =>
        console.error("Privacy operations failed:", error.message)
      )
  );
  return task;
};

export const stopPrivacyOperations = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("privacy-operations");
};
