import Candidate from "../models/Candidate.js";
import { sendWhatsappTemplateSafely } from "./msg91.js";
import { normalizeLocale, localeRegistry } from "../config/localeRegistry.js";

const clean = (value, fallback) => String(value || fallback || "").trim();
const clientApplicationsUrl = (locale = "en") => `${String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}/${normalizeLocale(locale)}/candidate/applications`;
const clientJobUrl = (job) => {
  const section = job?.jobType === "internship" ? "internships" : "jobs";
  return `${String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}/${section}/${job?.slug || job?._id}`;
};

const formatInterviewDate = (value, locale = "en") => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Schedule available in KitchenJobs";
  return new Intl.DateTimeFormat(localeRegistry[normalizeLocale(locale)].tag, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date);
};

const labels = {en:{candidate:"Candidate",job:"Job",company:"Hiring company",updated:"Updated",online:"Online",in_person:"In person",phone:"Phone",details:"See application details",link:"The recruiter will share the meeting link",call:"The recruiter will call your registered phone number",shortlisted:"Shortlisted",interview_scheduled:"Interview scheduled",hired:"Hired",rejected:"Not selected",withdrawn:"Withdrawn"},hi:{candidate:"उम्मीदवार",job:"नौकरी",company:"भर्ती करने वाली कंपनी",updated:"स्थिति बदली है",online:"ऑनलाइन",in_person:"सामने मिलकर",phone:"फ़ोन",details:"आवेदन में जानकारी देखें",link:"भर्ती करने वाला व्यक्ति मीटिंग लिंक भेजेगा",call:"भर्ती करने वाला व्यक्ति आपके पंजीकृत नंबर पर फ़ोन करेगा",shortlisted:"अगले चरण के लिए चुना गया",interview_scheduled:"इंटरव्यू तय है",hired:"नौकरी के लिए चुना गया",rejected:"चयन नहीं हुआ",withdrawn:"आवेदन वापस लिया"}};
const localeLabels = (locale) => labels[normalizeLocale(locale)] || labels.en;
const formatInterviewMode = (mode, locale) => localeLabels(locale)[mode] || localeLabels(locale).details;
const formatInterviewDetails = (application, locale) => {
  const interview = application?.interview || {};
  const text = localeLabels(locale);
  if (interview.mode === "online") return clean(interview.meetingLink, text.link);
  if (interview.mode === "in_person") return clean(interview.location, application?.jobSnapshot?.location || text.details);
  if (interview.mode === "phone") return text.call;
  return text.details;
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
  const locale = normalizeLocale(recipient.candidate.settings?.uiLanguage);
  return sendWhatsappTemplateSafely({
    event,
    phone: recipient.user.phone,
    recipientUser: recipient.user._id,
    variables: typeof variables === "function" ? variables(locale) : variables,
    messageType: event,
    metadata,
    locale,
  }, `${event} WhatsApp notification`);
};

export const sendApplicationSubmittedWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "application_submitted",
  variables: (locale) => [
    clean(application.candidateSnapshot?.name, localeLabels(locale).candidate),
    clean(application.jobSnapshot?.title, localeLabels(locale).job),
    clean(application.jobSnapshot?.companyName, localeLabels(locale).company),
    `KJ-APP-${String(application._id).slice(-8).toUpperCase()}`,
    clientApplicationsUrl(locale),
  ],
  metadata: { applicationId: application._id, jobId: application.job },
});

export const sendApplicationStatusWhatsapp = (application, statusLabel) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "application_status",
  variables: (locale) => [
    clean(application.candidateSnapshot?.name, localeLabels(locale).candidate),
    clean(application.jobSnapshot?.title, localeLabels(locale).job),
    clean(application.jobSnapshot?.companyName, localeLabels(locale).company),
    localeLabels(locale)[application.status] || clean(statusLabel, localeLabels(locale).updated),
    clientApplicationsUrl(locale),
  ],
  metadata: { applicationId: application._id, jobId: application.job, status: statusLabel },
});

export const sendInterviewScheduledWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "interview_scheduled",
  variables: (locale) => [
    clean(application.candidateSnapshot?.name, localeLabels(locale).candidate),
    clean(application.jobSnapshot?.title, localeLabels(locale).job),
    clean(application.jobSnapshot?.companyName, localeLabels(locale).company),
    formatInterviewDate(application.interview?.scheduledAt, locale),
    formatInterviewMode(application.interview?.mode, locale),
    formatInterviewDetails(application, locale),
    clientApplicationsUrl(locale),
  ],
  metadata: { applicationId: application._id, jobId: application.job, scheduledAt: application.interview?.scheduledAt },
});

export const sendInterviewReminderWhatsapp = (application) => sendToCandidate({
  candidateUser: application.candidateUser,
  event: "interview_reminder",
  variables: (locale) => [
    clean(application.candidateSnapshot?.name, localeLabels(locale).candidate),
    clean(application.jobSnapshot?.title, localeLabels(locale).job),
    clean(application.jobSnapshot?.companyName, localeLabels(locale).company),
    formatInterviewDate(application.interview?.scheduledAt, locale),
    formatInterviewMode(application.interview?.mode, locale),
    formatInterviewDetails(application, locale),
    clientApplicationsUrl(locale),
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
