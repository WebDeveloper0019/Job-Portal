import Candidate from "../models/Candidate.js";
import { sendWhatsappTemplateSafely } from "./msg91.js";

const clean = (value, fallback) => String(value || fallback || "").trim();
const clientApplicationsUrl = () => `${String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}/candidate/applications`;
const clientJobUrl = (job) => {
  const section = job?.jobType === "internship" ? "internships" : "jobs";
  return `${String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}/${section}/${job?.slug || job?._id}`;
};

const formatInterviewDate = (value) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Schedule available in KitchenJobs";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
};

const formatInterviewMode = (mode) => ({ online: "Online", in_person: "In person", phone: "Phone" })[mode] || "See application details";
const formatInterviewDetails = (application) => {
  const interview = application?.interview || {};
  if (interview.mode === "online") return clean(interview.meetingLink, "The recruiter will share the meeting link");
  if (interview.mode === "in_person") return clean(interview.location, application?.jobSnapshot?.location || "See application details");
  if (interview.mode === "phone") return "The recruiter will call your registered phone number";
  return "See your KitchenJobs application for details";
};

const loadRecipient = (candidateUser) => Candidate.findOne({ user: candidateUser })
  .select("user settings")
  .populate("user", "name phone status isPhoneVerified consents")
  .lean();

const eligibleRecipient = async (candidateUser, { marketing = false } = {}) => {
  const candidate = await loadRecipient(candidateUser);
  const user = candidate?.user;
  if (!candidate || !user || user.status !== "active" || !user.phone || !user.isPhoneVerified) return null;
  if (candidate.settings?.whatsappNotifications === false) return null;
  if (user.consents?.contactByPhoneAndEmail?.accepted !== true) return null;
  if (marketing && (candidate.settings?.whatsappJobAlertsConsent !== true || user.consents?.jobAlertsAndNewsletter?.accepted !== true)) return null;
  return { candidate, user };
};

const sendToCandidate = async ({ candidateUser, event, variables, marketing = false, metadata = {} }) => {
  const recipient = await eligibleRecipient(candidateUser, { marketing });
  if (!recipient) return null;
  return sendWhatsappTemplateSafely({
    event,
    phone: recipient.user.phone,
    recipientUser: recipient.user._id,
    variables,
    messageType: event,
    metadata,
  }, `${event} WhatsApp notification`);
};

export const sendApplicationSubmittedWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "application_submitted",
  variables: [
    clean(application.candidateSnapshot?.name, "Candidate"),
    clean(application.jobSnapshot?.title, "Job"),
    clean(application.jobSnapshot?.companyName, "Hiring company"),
    `KJ-APP-${String(application._id).slice(-8).toUpperCase()}`,
    clientApplicationsUrl(),
  ],
  metadata: { applicationId: application._id, jobId: application.job },
});

export const sendApplicationStatusWhatsapp = (application, statusLabel) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "application_status",
  variables: [
    clean(application.candidateSnapshot?.name, "Candidate"),
    clean(application.jobSnapshot?.title, "Job"),
    clean(application.jobSnapshot?.companyName, "Hiring company"),
    clean(statusLabel, "Updated"),
    clientApplicationsUrl(),
  ],
  metadata: { applicationId: application._id, jobId: application.job, status: statusLabel },
});

export const sendInterviewScheduledWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "interview_scheduled",
  variables: [
    clean(application.candidateSnapshot?.name, "Candidate"),
    clean(application.jobSnapshot?.title, "Job"),
    clean(application.jobSnapshot?.companyName, "Hiring company"),
    formatInterviewDate(application.interview?.scheduledAt),
    formatInterviewMode(application.interview?.mode),
    formatInterviewDetails(application),
    clientApplicationsUrl(),
  ],
  metadata: { applicationId: application._id, jobId: application.job, scheduledAt: application.interview?.scheduledAt },
});

export const sendInterviewReminderWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "interview_reminder",
  variables: [
    clean(application.candidateSnapshot?.name, "Candidate"),
    clean(application.jobSnapshot?.title, "Job"),
    clean(application.jobSnapshot?.companyName, "Hiring company"),
    formatInterviewDate(application.interview?.scheduledAt),
    formatInterviewMode(application.interview?.mode),
    formatInterviewDetails(application),
    clientApplicationsUrl(),
  ],
  metadata: { applicationId: application._id, jobId: application.job, scheduledAt: application.interview?.scheduledAt },
});

export const sendCandidateInviteWhatsapp = ({ candidateUser, candidateName, companyName, job }) => sendToCandidate({
  candidateUser,
  event: "candidate_invite",
  marketing: true,
  variables: [
    clean(candidateName, "Candidate"),
    clean(companyName, "A verified recruiter"),
    clean(job?.title, "Job opportunity"),
    clean(job?.location?.city, "your preferred location"),
    clientJobUrl(job),
  ],
  metadata: { jobId: job?._id },
});
