import cron from "node-cron";
import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import { normalizeLocale } from "../config/localeRegistry.js";
import { createNotification } from "./createNotification.js";
import { sendEmailSafely } from "./sendEmail.js";
import { interviewReminderEmail } from "./emailTemplates.js";
import { sendInterviewReminderWhatsapp } from "./whatsappNotifications.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

const DEFAULT_REMINDER_WINDOW_HOURS = 24;
const DEFAULT_CRON_EXPRESSION = "*/15 * * * *";

let reminderTask = null;
let sweepInProgress = false;

const getReminderWindowMs = () => {
  const hours = Number(
    process.env.INTERVIEW_REMINDER_WINDOW_HOURS ||
      DEFAULT_REMINDER_WINDOW_HOURS
  );
  return Math.max(1, hours) * 60 * 60 * 1000;
};

const getClientApplicationsUrl = (locale = "en") => {
  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  return clientUrl ? `${clientUrl}/${normalizeLocale(locale)}/candidate/applications` : undefined;
};

const buildReminderMessage = (application) => {
  const scheduledAt = application.interview?.scheduledAt
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(application.interview.scheduledAt))
    : "soon";

  return `Reminder: your interview for ${application.jobSnapshot?.title} is scheduled on ${scheduledAt}.`;
};

export const runInterviewReminderSweep = async ({
  now = new Date(),
  limit = 100,
} = {}) => {
  if (sweepInProgress) return { scanned: 0, sent: 0, skipped: true };

  sweepInProgress = true;
  const windowEnd = new Date(now.getTime() + getReminderWindowMs());
  let sent = 0;

  try {
    const applications = await Application.find({
      status: "interview_scheduled",
      candidateUser: { $exists: true },
      "interview.scheduledAt": { $gte: now, $lte: windowEnd },
      "interview.reminderSentAt": { $exists: false },
    })
      .sort({ "interview.scheduledAt": 1, _id: 1 })
      .limit(limit);

    for (const application of applications) {
      const claim = await Application.updateOne(
        {
          _id: application._id,
          "interview.reminderSentAt": { $exists: false },
        },
        { $set: { "interview.reminderSentAt": new Date() } }
      );

      if (!claim.modifiedCount) continue;

      const candidate = await Candidate.findOne({ user: application.candidateUser }).select("settings.uiLanguage").lean();
      const locale = normalizeLocale(candidate?.settings?.uiLanguage);
      const dashboardUrl = getClientApplicationsUrl(locale);

      await createNotification({
        recipient: application.candidateUser,
        type: "interview_reminder",
        title: "Interview reminder",
        eventCode: "INTERVIEW_REMINDER",
        eventData: { jobTitle: application.jobSnapshot?.title, scheduledAt: application.interview?.scheduledAt?.toISOString() },
        message: buildReminderMessage(application),
        entityType: "application",
        entityId: application._id,
        actionUrl: "/candidate/applications",
      });

      await sendEmailSafely(
        {
          to: application.candidateSnapshot?.email,
          subject: locale === "hi" ? `इंटरव्यू की याद: ${application.jobSnapshot?.title}` : `Interview reminder: ${application.jobSnapshot?.title}`,
          html: interviewReminderEmail({
            candidateName: application.candidateSnapshot?.name,
            jobTitle: application.jobSnapshot?.title,
            interview: application.interview,
            dashboardUrl,
            locale,
          }),
          tags: [{ name: "category", value: "interview_reminder" }],
        },
        "interview reminder notification"
      );
      await sendInterviewReminderWhatsapp(application);

      sent += 1;
    }

    return { scanned: applications.length, sent, skipped: false };
  } finally {
    sweepInProgress = false;
  }
};

export const startInterviewReminderScheduler = () => {
  if (reminderTask) return reminderTask;
  const enabled = process.env.INTERVIEW_REMINDERS_ENABLED !== "false";

  const expression =
    process.env.INTERVIEW_REMINDER_CRON || DEFAULT_CRON_EXPRESSION;
  registerWorker("interview-reminders", { enabled, schedule: expression, critical: true, staleAfterMs: 45 * 60_000 });
  if (!enabled) return null;

  reminderTask = cron.schedule(expression, () => {
    runTrackedWorker("interview-reminders", () => runInterviewReminderSweep()).catch((error) => {
      console.error("Interview reminder sweep failed:", error.message);
    });
  });

  return reminderTask;
};

export const stopInterviewReminderScheduler = () => {
  if (!reminderTask) return;
  reminderTask.stop();
  reminderTask = null;
  markWorkerStopped("interview-reminders");
};
