import cron from "node-cron";
import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import { normalizeLocale } from "../config/localeRegistry.js";
import { createNotification } from "./createNotification.js";
import { sendEmailSafely } from "./sendEmail.js";
import { interviewReminderEmail } from "./emailTemplates.js";
import { sendInterviewReminderWhatsapp } from "./whatsappNotifications.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

const DEFAULT_CRON_EXPRESSION = "*/15 * * * *";

let reminderTask = null;
let sweepInProgress = false;

const getClientApplicationsUrl = (locale = "en") => {
  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  return clientUrl ? `${clientUrl}/${normalizeLocale(locale)}/candidate/applications` : undefined;
};

const buildReminderMessage = (application, stage) => {
  const scheduledAt = application.interview?.scheduledAt
    ? new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(application.interview.scheduledAt))
    : "soon";

  if (stage === "followup") {
    return `Please record what happened in your interview for ${application.jobSnapshot?.title}. Your answer is checked independently from the recruiter.`;
  }
  return `${stage === "2h" ? "Your interview is coming up soon" : "Interview reminder"}: ${application.jobSnapshot?.title} is scheduled on ${scheduledAt}.`;
};

export const runInterviewReminderSweep = async ({
  now = new Date(),
  limit = 100,
} = {}) => {
  if (sweepInProgress) return { scanned: 0, sent: 0, skipped: true };

  sweepInProgress = true;
  const window24Start = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const window24End = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const window2Start = new Date(now.getTime() + 90 * 60 * 1000);
  const window2End = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const followupStart = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  let sent = 0;

  try {
    const applications = await Application.find({
      status: "interview_scheduled",
      candidateUser: { $exists: true },
      "interview.status": { $in: ["scheduled", "rescheduled"] },
      $or: [
        { "interview.scheduledAt": { $gte: window24Start, $lte: window24End }, "interview.reminder24SentAt": { $exists: false } },
        { "interview.scheduledAt": { $gte: window2Start, $lte: window2End }, "interview.reminder2SentAt": { $exists: false } },
        { "interview.scheduledAt": { $gte: followupStart, $lte: now }, "interview.followupSentAt": { $exists: false } },
      ],
    })
      .sort({ "interview.scheduledAt": 1, _id: 1 })
      .limit(limit);

    for (const application of applications) {
      const scheduledAt = new Date(application.interview.scheduledAt);
      const untilMs = scheduledAt.getTime() - now.getTime();
      const stage = untilMs <= 0 ? "followup" : untilMs <= 2 * 60 * 60 * 1000 ? "2h" : "24h";
      const claimField = stage === "followup" ? "interview.followupSentAt" : stage === "2h" ? "interview.reminder2SentAt" : "interview.reminder24SentAt";
      const claim = await Application.updateOne(
        {
          _id: application._id,
          [claimField]: { $exists: false },
        },
        { $set: { [claimField]: new Date(), ...(stage === "24h" ? { "interview.reminderSentAt": new Date() } : {}) } }
      );

      if (!claim.modifiedCount) continue;

      const candidate = await Candidate.findOne({ user: application.candidateUser }).select("settings.uiLanguage").lean();
      const locale = normalizeLocale(candidate?.settings?.uiLanguage);
      const dashboardUrl = getClientApplicationsUrl(locale);

      await createNotification({
        recipient: application.candidateUser,
        type: "interview_reminder",
        title: stage === "followup" ? "How did your interview go?" : "Interview reminder",
        eventCode: stage === "followup" ? "INTERVIEW_FOLLOWUP" : `INTERVIEW_REMINDER_${stage.toUpperCase()}`,
        eventData: { jobTitle: application.jobSnapshot?.title, scheduledAt: application.interview?.scheduledAt?.toISOString(), stage },
        message: buildReminderMessage(application, stage),
        entityType: "application",
        entityId: application._id,
        actionUrl: `/candidate/applications?application=${application._id}`,
      });

      await sendEmailSafely(
        {
          to: application.candidateSnapshot?.email,
          subject: stage === "followup"
            ? (locale === "hi" ? `आपका इंटरव्यू कैसा रहा: ${application.jobSnapshot?.title}` : `How did your interview go: ${application.jobSnapshot?.title}`)
            : (locale === "hi" ? `इंटरव्यू की याद: ${application.jobSnapshot?.title}` : `Interview reminder: ${application.jobSnapshot?.title}`),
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
      if (stage !== "followup") await sendInterviewReminderWhatsapp(application);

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
