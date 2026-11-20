import mongoose from "mongoose";
import Application from "../models/Application.js";
import Candidate from "../models/Candidate.js";
import { normalizeLocale } from "../config/localeRegistry.js";
import Job from "../models/Job.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeCompanyLogo } from "../utils/companyLogo.js";
import ApiError from "../utils/ApiError.js";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";
import { createNotification } from "../utils/createNotification.js";
import { markJobEngagement } from "../services/jobAlerts/service.js";
import { bumpCacheVersion } from "../utils/cache.js";
import { sendEmailSafely } from "../utils/sendEmail.js";
import {
  applicationMilestoneEmail,
  applicationSubmittedEmail,
} from "../utils/emailTemplates.js";
import { sendApplicationSubmittedWhatsapp } from "../utils/whatsappNotifications.js";
import { getActiveCandidatePlan, getCandidateApplicationDayWindow } from "../utils/candidatePlans.js";
import {
  isSupportedOpportunityLanguage,
  translateOpportunityCards,
} from "../utils/opportunityTranslator.js";
import {
  CANDIDATE_OFFER_ACTIONS,
  candidatePlacementView,
  derivePlacementStatus,
  normalizePlacementNote,
} from "../utils/placementOutcomes.js";
import {
  CANDIDATE_INTERVIEW_ACTIONS,
  candidateInterviewView,
  deriveInterviewCoordinationStatus,
  normalizeInterviewNote,
} from "../utils/interviewCoordination.js";

const jobTypeLabels = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
  freelance: "Freelance",
};

const statusLabels = {
  applied: "Applied",
  viewed: "Viewed",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const periodLabels = {
  monthly: "month",
  yearly: "year",
  daily: "day",
  hourly: "hour",
};

const formatCompactAmount = (amount) => {
  if (!amount && amount !== 0) return "";
  if (amount >= 100000) return `₹${Number((amount / 100000).toFixed(1))}L`;
  if (amount >= 1000) return `₹${Math.round(amount / 1000)}k`;
  return `₹${amount}`;
};

const formatSalary = (salary = {}) => {
  if (!salary.isDisclosed) return "Not disclosed";
  const period = periodLabels[salary.period] || "month";

  if (salary.min && salary.max) {
    return `${formatCompactAmount(salary.min)} - ${formatCompactAmount(
      salary.max
    )}/${period}`;
  }

  if (salary.min) return `${formatCompactAmount(salary.min)}+/${period}`;
  if (salary.max) return `Up to ${formatCompactAmount(salary.max)}/${period}`;
  return "Not disclosed";
};

const formatExperience = (experience = {}) => {
  if (experience.level === "fresher") return "Fresher";
  if (experience.min && experience.max) return `${experience.min}-${experience.max} years`;
  if (experience.min) return `${experience.min}+ years`;
  if (experience.max) return `0-${experience.max} years`;
  return "Any experience";
};

const formatDate = (date) => {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
};

const getProgressStep = (status) => {
  const progressMap = {
    applied: 1,
    viewed: 2,
    under_review: 2,
    shortlisted: 2,
    interview_scheduled: 3,
    hired: 4,
    rejected: 2,
    withdrawn: 1,
  };

  return progressMap[status] || 1;
};

const getCandidateOrThrow = async (userId) => {
  const candidate = await Candidate.findOne({ user: userId }).populate(
    "user",
    "name email phone avatar"
  );

  if (!candidate) {
    throw new ApiError(404, "Complete your candidate profile before applying.");
  }

  return candidate;
};

const sanitizeText = (value, maxLength = 1000) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

const isExpectedSalaryQuestion = (question = {}) =>
  String(question.id || "").includes("expected-salary") ||
  /expected\s+salary/i.test(String(question.question || ""));

const sanitizeExpectedSalaryAnswer = (value) => {
  if (value === undefined || value === null || value === "") return "";

  const raw = String(value).trim();
  if (/[<>]|https?:\/\/|www\./i.test(raw)) {
    throw new ApiError(400, "Enter a valid expected salary amount.");
  }

  const normalized = raw.replace(/,/g, "").toLowerCase();
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) {
    throw new ApiError(400, "Enter a valid expected salary amount.");
  }

  let amount = Number(match[0]);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new ApiError(400, "Enter a valid expected salary amount.");
  }

  if (/\blpa\b|\blakh\b|\blac\b/.test(normalized)) {
    amount *= 100000;
  } else if (/\bk\b/.test(normalized)) {
    amount *= 1000;
  }

  amount = Math.round(amount);
  if (amount > 12000000) {
    throw new ApiError(
      400,
      "Expected salary looks too high. Please enter a realistic amount."
    );
  }

  return String(amount);
};

const defaultJobScreeningQuestions = [
  {
    id: "default-total-experience",
    question: "How many years of relevant hospitality experience do you have?",
    type: "single_select",
    options: ["Fresher", "0-1 Years", "1-2 Years", "2-4 Years", "5+ Years"],
    required: true,
  },
  {
    id: "default-notice-period",
    question: "When can you join?",
    type: "single_select",
    options: ["Immediate", "Within 7 days", "Within 15 days", "Within 30 days", "More than 30 days"],
    required: true,
  },
  {
    id: "default-shift",
    question: "Are you comfortable with rotational or late shifts?",
    type: "yes_no",
    options: ["Yes", "No"],
    required: true,
  },
  {
    id: "default-expected-salary",
    question: "What is your expected salary?",
    type: "short_text",
    options: [],
    required: false,
  },
];

const defaultInternshipScreeningQuestions = [
  {
    id: "default-education",
    question: "What are you currently studying or recently completed?",
    type: "short_text",
    options: [],
    required: true,
  },
  {
    id: "default-start-date",
    question: "When can you start the internship?",
    type: "date",
    options: [],
    required: true,
  },
  {
    id: "default-duration",
    question: "How long are you available for this internship?",
    type: "single_select",
    options: ["1 Month", "2-3 Months", "4-6 Months", "6+ Months"],
    required: true,
  },
  {
    id: "default-interest",
    question: "Why do you want this internship?",
    type: "long_text",
    options: [],
    required: false,
  },
];

const getScreeningQuestions = (job) => {
  const customQuestions = Array.isArray(job.screeningQuestions)
    ? job.screeningQuestions
    : [];
  const defaultQuestions = job.jobType === "internship"
    ? defaultInternshipScreeningQuestions
    : defaultJobScreeningQuestions;
  const seen = new Set(defaultQuestions.map((question) => normalizeQuestionText(question.question)));
  const uniqueCustomQuestions = customQuestions.map((question) => ({
      id: String(question._id || question.id),
      question: question.question,
      type: question.type || "short_text",
      options: Array.isArray(question.options) ? question.options : [],
      required: Boolean(question.required),
    })).filter((question) => {
      const key = normalizeQuestionText(question.question);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return [...defaultQuestions, ...uniqueCustomQuestions];
};

const shouldSendApplicationMilestoneEmail = (count) =>
  count >= 20 && count % 20 === 0;

const normalizeQuestionText = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const normalizeAnswer = (question, rawAnswer) => {
  if (isExpectedSalaryQuestion(question)) {
    return sanitizeExpectedSalaryAnswer(rawAnswer);
  }

  if (question.type === "multi_select") {
    const values = Array.isArray(rawAnswer) ? rawAnswer : [rawAnswer];
    return values
      .map((value) => sanitizeText(value, 120))
      .filter(Boolean)
      .slice(0, 10);
  }

  if (question.type === "number") {
    const value = Number(rawAnswer);
    return Number.isFinite(value) ? value : "";
  }

  if (question.type === "yes_no") {
    const value = sanitizeText(rawAnswer, 10).toLowerCase();
    if (["yes", "no"].includes(value)) return value === "yes" ? "Yes" : "No";
    return "";
  }

  const maxLength = question.type === "long_text" ? 1000 : 250;
  return sanitizeText(rawAnswer, maxLength);
};

const buildScreeningAnswers = (job, submittedAnswers = []) => {
  const questions = getScreeningQuestions(job);
  const submittedById = new Map(
    (Array.isArray(submittedAnswers) ? submittedAnswers : []).map((item) => [
      String(item?.questionId || item?.id || ""),
      item?.answer,
    ])
  );

  return questions.map((question) => {
    const answer = normalizeAnswer(question, submittedById.get(question.id));
    const isEmpty = Array.isArray(answer) ? answer.length === 0 : !answer;

    if (question.required && isEmpty) {
      throw new ApiError(400, `Please answer: ${question.question}`);
    }

    if (
      !isEmpty &&
      ["single_select", "multi_select"].includes(question.type) &&
      question.options?.length
    ) {
      const answers = Array.isArray(answer) ? answer : [answer];
      const invalidAnswer = answers.find(
        (value) => !question.options.includes(value)
      );
      if (invalidAnswer) {
        throw new ApiError(400, `Please select a valid answer for: ${question.question}`);
      }
    }

    return {
      questionId: question.id,
      question: question.question,
      type: question.type,
      answer,
    };
  });
};

const formatApplicationCard = (application) => ({
  id: application._id,
  jobId: application.job,
  jobSlug: application.jobSnapshot.slug,
  jobTitle: application.jobSnapshot.title,
  company: application.jobSnapshot.companyName,
  logo: normalizeCompanyLogo(application.jobSnapshot.companyLogo),
  location: application.jobSnapshot.location,
  appliedDate: formatDate(application.appliedAt),
  appliedAt: application.appliedAt,
  waitingHours: application.status === "applied" && application.appliedAt
    ? Math.max(0, Math.floor((Date.now() - new Date(application.appliedAt).getTime()) / 3_600_000))
    : 0,
  status: statusLabels[application.status] || application.status,
  rawStatus: application.status,
  type: application.jobSnapshot.jobType,
  salary: application.jobSnapshot.salary,
  experience: application.jobSnapshot.experience,
  screeningAnswers: application.screeningAnswers || [],
  coverNote: application.coverNote || "",
  recruiterActivity:
    application.recruiterActivity?.lastActionLabel ||
    "Application submitted successfully",
  progress: getProgressStep(application.status),
  interview: candidateInterviewView(application.interview),
  timeline: application.timeline,
  recruiterDecision: application.recruiterDecision ? {
    reasonCode: application.recruiterDecision.reasonCode,
    candidateMessage: application.recruiterDecision.candidateMessage,
    messageCustomized: Boolean(application.recruiterDecision.messageCustomized),
    decidedAt: application.recruiterDecision.decidedAt,
    source: application.recruiterDecision.source,
  } : null,
  placementOutcome: candidatePlacementView(application.placementOutcome),
  canWithdraw: !["hired", "rejected", "withdrawn"].includes(application.status),
});

export const applyToJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { coverNote, answers } = req.body;

  const [candidate, job] = await Promise.all([
    getCandidateOrThrow(req.user._id),
    Job.findOne({
      _id: jobId,
      status: "active",
      moderationStatus: { $in: ["approved", null] },
      $and: [
        { $or: [
          { expiresAt: { $gt: new Date() } },
          { expiresAt: null },
          { expiresAt: { $exists: false } },
        ] },
        { $or: [
          { jobType: { $ne: "internship" } },
          { "internshipDetails.applicationDeadline": { $gt: new Date() } },
          { "internshipDetails.applicationDeadline": null },
          { "internshipDetails.applicationDeadline": { $exists: false } },
        ] },
      ],
    }).populate(
      "postedBy",
      "name email"
    ),
  ]);

  if (!job) {
    throw new ApiError(404, "This job or internship is no longer available.");
  }

  const activePlan = getActiveCandidatePlan(candidate.plan);
  const applicationLimit = activePlan.entitlements.applicationsPerDay;
  const applicationDay =
    applicationLimit === null ? null : getCandidateApplicationDayWindow();

  const screeningAnswers = buildScreeningAnswers(job, answers);

  const applicationPayload = {
    candidate: candidate._id,
    candidateUser: req.user._id,
    job: job._id,
    recruiter: job.postedBy?._id,
    priorityApplication: Boolean(activePlan.entitlements.priorityApplications),
    candidatePlanAtApply: activePlan.key,
    coverNote: sanitizeText(coverNote, 1000),
    screeningAnswers,
    jobSnapshot: {
      title: job.title,
      slug: job.slug,
      companyName: job.company.name,
      companyLogo: job.company.logo,
      location: job.location.city,
      jobType: jobTypeLabels[job.jobType] || job.jobType,
      salary: formatSalary(job.salary),
      experience: formatExperience(job.experience),
    },
    candidateSnapshot: {
      name: candidate.user.name,
      email: candidate.user.email,
      phone: candidate.user.phone,
      headline: candidate.headline,
      currentCity: candidate.currentCity,
      totalExperienceMonths: candidate.totalExperienceMonths,
      skills: candidate.skills,
    },
    resumeSnapshot: {
      url: candidate.resume?.url,
      publicId: candidate.resume?.publicId,
      originalName: candidate.resume?.originalName,
      fileType: candidate.resume?.fileType,
      size: candidate.resume?.size,
      uploadedAt: candidate.resume?.uploadedAt,
      aiAssisted: Boolean(
        candidate.resume?.studio?.aiAssisted &&
          ["completed", "downloaded"].includes(candidate.resume?.studio?.status) &&
          candidate.resume?.studio?.savedAt &&
          candidate.resume?.studio?.aiGeneratedAt &&
          new Date(candidate.resume.studio.savedAt).getTime() >=
            new Date(candidate.resume.studio.aiGeneratedAt).getTime()
      ),
    },
    timeline: [
      {
        status: "applied",
        label: "Applied",
        note: "Application submitted successfully.",
        at: new Date(),
        by: req.user._id,
      },
    ],
    recruiterActivity: {
      lastActionAt: new Date(),
      lastActionLabel: "Application submitted successfully",
    },
  };

  const session = await mongoose.startSession();
  let application;
  try {
    await session.withTransaction(async () => {
      const existingApplication = await Application.exists({
        candidate: candidate._id,
        job: job._id,
      }).session(session);

      if (existingApplication) {
        throw new ApiError(409, "You have already applied to this opportunity.");
      }

      if (applicationLimit !== null) {
        const dayKey = applicationDay.start.toISOString();
        const currentQuota = await Candidate.findById(candidate._id)
          .select("applicationQuota")
          .session(session)
          .lean();
        const quotaMatchesDay =
          currentQuota?.applicationQuota?.dayKey === dayKey;
        const existingCount = quotaMatchesDay
          ? Number(currentQuota.applicationQuota.count || 0)
          : await Application.countDocuments({
            candidate: candidate._id,
            appliedAt: {
              $gte: applicationDay.start,
              $lt: applicationDay.resetsAt,
            },
          }).session(session);

        if (existingCount >= applicationLimit) {
          throw new ApiError(
            403,
            `Your ${activePlan.name} plan includes ${applicationLimit} applications per day. Upgrade your plan to apply to more opportunities.`,
            {
              code: "CANDIDATE_APPLICATION_LIMIT_REACHED",
              details: {
                plan: activePlan.key,
                limit: applicationLimit,
                used: existingCount,
                resetsAt: applicationDay.resetsAt,
                timeZone: applicationDay.timeZone,
              },
            }
          );
        }

        const reservedCandidate = await Candidate.findOneAndUpdate(
          {
            _id: candidate._id,
            $or: [
              { "applicationQuota.dayKey": { $ne: dayKey } },
              { "applicationQuota.count": { $lt: applicationLimit } },
            ],
          },
          [
            {
              $set: {
                applicationQuota: {
                  dayKey,
                  count: {
                    $cond: [
                      { $eq: ["$applicationQuota.dayKey", dayKey] },
                      {
                        $add: [
                          { $ifNull: ["$applicationQuota.count", 0] },
                          1,
                        ],
                      },
                      existingCount + 1,
                    ],
                  },
                  resetsAt: applicationDay.resetsAt,
                  timeZone: applicationDay.timeZone,
                },
              },
            },
          ],
          { returnDocument: "after", session, updatePipeline: true }
        );
        if (!reservedCandidate) {
          throw new ApiError(
            403,
            `Your ${activePlan.name} plan includes ${applicationLimit} applications per day. Upgrade your plan to apply to more opportunities.`,
            {
              code: "CANDIDATE_APPLICATION_LIMIT_REACHED",
              details: {
                plan: activePlan.key,
                limit: applicationLimit,
                used: existingCount,
                resetsAt: applicationDay.resetsAt,
                timeZone: applicationDay.timeZone,
              },
            }
          );
        }
      }

      [application] = await Application.create([applicationPayload], { session });
      await Job.updateOne(
        { _id: job._id },
        { $inc: { applicationsCount: 1 } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  await markJobEngagement({ candidateUser: req.user._id, job: job._id, type: "applied" }).catch(() => null);
  await bumpCacheVersion("jobs");
  const totalApplications = Number(job.applicationsCount || 0) + 1;

  if (job.postedBy?._id) {
    await createNotification({
      recipient: job.postedBy._id,
      type: "application_received",
      title: "New application received",
      message: `${candidate.user.name} applied for ${job.title}.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: `/recruiter/dashboard/${job._id}`,
    });
  }

  const candidateLocale = normalizeLocale(candidate.settings?.uiLanguage);
  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  const jobUrl = clientUrl
    ? `${clientUrl}/${candidateLocale}/${job.jobType === "internship" ? "internships" : "jobs"}/${job.slug}`
    : undefined;

  await sendEmailSafely(
    {
      to: candidate.user.email,
      subject: `${candidateLocale === "hi" ? "आवेदन जमा हो गया" : "Application submitted"}: ${job.title}`,
      html: applicationSubmittedEmail({
        name: candidate.user.name,
        jobTitle: job.title,
        companyName: job.company.name,
        jobUrl,
        locale: candidateLocale,
      }),
      tags: [{ name: "category", value: "application_submitted" }],
    },
    "candidate application confirmation"
  );
  await sendApplicationSubmittedWhatsapp(application);

  if (job.postedBy?.email && shouldSendApplicationMilestoneEmail(totalApplications)) {
    await sendEmailSafely(
      {
        to: job.postedBy.email,
        subject: `${totalApplications} applications for ${job.title}`,
        html: applicationMilestoneEmail({
          recruiterName: job.postedBy.name,
          jobTitle: job.title,
          applicationCount: totalApplications,
          dashboardUrl: clientUrl
            ? `${clientUrl}/recruiter/dashboard/${job._id}`
            : undefined,
        }),
        tags: [{ name: "category", value: "application_milestone" }],
        idempotencyKey: `application-milestone-${job._id}-${totalApplications}`,
      },
      "recruiter application milestone email"
    );
  }

  res.status(201).json({
    success: true,
    message: job.jobType === "internship"
      ? "Internship application submitted successfully."
      : "Job application submitted successfully.",
    data: {
      application: formatApplicationCard(application),
    },
  });
});

export const getMyApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getSafePagination(req.query);

  const filter = { candidateUser: req.user._id };

  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  if (req.query.opportunityType === "internships") {
    filter["jobSnapshot.jobType"] = { $in: ["Internship", "internship"] };
  } else if (req.query.opportunityType === "jobs") {
    filter["jobSnapshot.jobType"] = { $nin: ["Internship", "internship"] };
  }

  const dateRanges = { "7d": 7, "30d": 30, "90d": 90 };
  const rangeDays = dateRanges[req.query.dateRange];
  if (rangeDays) filter.appliedAt = { $gte: new Date(Date.now() - rangeDays * 86400000) };

  const keyword = getSafeSearchRegex(req.query.keyword);
  if (keyword) {
    filter.$or = [
      { "jobSnapshot.title": keyword },
      { "jobSnapshot.companyName": keyword },
    ];
  }

  const [applications, total, stats, upcomingInterview] = await Promise.all([
    Application.find(filter).sort({ appliedAt: -1 }).skip(skip).limit(limit).lean(),
    Application.countDocuments(filter),
    Application.aggregate([
      { $match: { candidateUser: req.user._id } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    Application.findOne({ candidateUser: req.user._id, status: "interview_scheduled", "interview.scheduledAt": { $gte: new Date() }, "interview.status": { $in: ["scheduled", "rescheduled"] } }).sort({ "interview.scheduledAt": 1 }).lean(),
  ]);

  const statsMap = stats.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});
  const formattedApplications = applications.map(formatApplicationCard);
  const formattedUpcomingInterview = upcomingInterview
    ? formatApplicationCard(upcomingInterview)
    : null;
  const requestedLanguage = String(req.query.language || "en").toLowerCase();
  let localizedApplications = formattedApplications;
  let localizedUpcomingInterview = formattedUpcomingInterview;
  if (isSupportedOpportunityLanguage(requestedLanguage)) {
    try {
      const cards = [
        ...formattedApplications.map((application) => ({
          jobId: application.jobId,
          title: application.jobTitle,
          tags: [],
        })),
        ...(formattedUpcomingInterview
          ? [{ jobId: formattedUpcomingInterview.jobId, title: formattedUpcomingInterview.jobTitle, tags: [] }]
          : []),
      ];
      const translatedCards = await translateOpportunityCards(cards, requestedLanguage);
      if (translatedCards) {
        localizedApplications = formattedApplications.map((application, index) => ({
          ...application,
          jobTitle: translatedCards[index]?.title || application.jobTitle,
          contentLanguage: translatedCards[index] ? requestedLanguage : "en",
          translationFallback: !translatedCards[index],
        }));
        if (formattedUpcomingInterview) {
          localizedUpcomingInterview = {
            ...formattedUpcomingInterview,
            jobTitle:
              translatedCards[formattedApplications.length]?.title ||
              formattedUpcomingInterview.jobTitle,
            contentLanguage: translatedCards[formattedApplications.length] ? requestedLanguage : "en",
            translationFallback: !translatedCards[formattedApplications.length],
          };
        }
      }
    } catch (error) {
      console.error("Candidate application translation unavailable:", error.message);
    }
  }

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalApplications: Object.values(statsMap).reduce((sum, count) => sum + count, 0),
        shortlisted: statsMap.shortlisted || 0,
        interviews: statsMap.interview_scheduled || 0,
      },
      applications: localizedApplications,
      upcomingInterview: localizedUpcomingInterview,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const withdrawMyApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({ _id: req.params.applicationId, candidateUser: req.user._id });
  if (!application) throw new ApiError(404, "Application not found.");
  if (["hired", "rejected", "withdrawn"].includes(application.status)) {
    throw new ApiError(409, `This application cannot be withdrawn because it is already ${statusLabels[application.status].toLowerCase()}.`);
  }
  const reason = sanitizeText(req.body?.reason, 300);
  application.status = "withdrawn";
  if (application.interview?.scheduledAt && ["scheduled", "rescheduled"].includes(application.interview.status)) {
    application.interview.status = "cancelled";
    application.interview.cancelledAt = new Date();
    application.interview.cancellationReason = reason || "Candidate withdrew the application.";
  }
  application.timeline.push({ status: "withdrawn", label: "Withdrawn", note: reason || "Application withdrawn by candidate.", at: new Date(), by: req.user._id });
  application.recruiterActivity = { ...application.recruiterActivity, lastActionAt: new Date(), lastActionLabel: "Withdrawn by candidate" };
  await application.save();
  if (application.recruiter) {
    await createNotification({ recipient: application.recruiter, type: "application_status_updated", title: "Application withdrawn", message: `${application.candidateSnapshot.name || "A candidate"} withdrew their application for ${application.jobSnapshot.title}.`, entityType: "application", entityId: application._id, actionUrl: "/recruiter/applications" });
  }
  res.status(200).json({ success: true, message: "Application withdrawn successfully.", data: { application: formatApplicationCard(application) } });
});

export const updateMyPlacementOutcome = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").trim();
  const note = normalizePlacementNote(req.body?.note);
  if (!CANDIDATE_OFFER_ACTIONS.includes(action)) {
    throw new ApiError(400, "Choose a valid offer or joining response.");
  }

  const application = await Application.findOne({
    _id: req.params.applicationId,
    candidateUser: req.user._id,
  });
  if (!application) throw new ApiError(404, "Application not found.");
  const outcome = application.placementOutcome;
  if (!outcome?.offer?.sentAt || outcome.withdrawnAt) {
    throw new ApiError(409, "There is no active employment offer to respond to.");
  }
  if (outcome.status === "verified") {
    throw new ApiError(409, "This joining outcome is already verified. Contact support if it is incorrect.");
  }

  const now = new Date();
  const responseActions = {
    accept_offer: "accepted",
    decline_offer: "declined",
    report_incorrect: "details_incorrect",
  };
  const joiningActions = {
    confirm_joined: "joined",
    joining_postponed: "postponed",
    did_not_join: "not_joined",
    employer_did_not_honour: "employer_did_not_honour",
  };

  if (responseActions[action]) {
    if (outcome.candidateResponse?.status && outcome.candidateResponse.status !== "pending") {
      throw new ApiError(409, "Your offer response is already recorded. Contact support to correct it.");
    }
    outcome.candidateResponse = {
      status: responseActions[action],
      note,
      respondedAt: now,
    };
  } else {
    if (outcome.candidateResponse?.status !== "accepted") {
      throw new ApiError(409, "Accept the offer before confirming the joining outcome.");
    }
    outcome.candidateJoining = {
      status: joiningActions[action],
      note,
      confirmedAt: now,
    };
  }

  outcome.status = derivePlacementStatus(outcome);
  if (outcome.status === "verified") {
    outcome.verifiedAt ||= now;
    application.status = "hired";
  }
  if (outcome.status === "disputed") outcome.disputedAt ||= now;
  outcome.history.push({ action, actorRole: "candidate", note, at: now, by: req.user._id });
  application.markModified("placementOutcome");
  await application.save();

  if (application.recruiter) {
    const statusLabel = outcome.status.replaceAll("_", " ");
    await createNotification({
      recipient: application.recruiter,
      type: "application_status_updated",
      title: "Candidate updated the placement outcome",
      message: `${application.candidateSnapshot?.name || "The candidate"} recorded ${statusLabel} for ${application.jobSnapshot?.title || "the position"}.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: `/recruiter/applications/${application._id}`,
      eventCode: outcome.status === "disputed" ? "PLACEMENT_OUTCOME_DISPUTED" : "PLACEMENT_OUTCOME_UPDATED",
      eventData: { jobTitle: application.jobSnapshot?.title, status: outcome.status },
    });
  }

  res.status(200).json({
    success: true,
    message: outcome.status === "verified"
      ? "Your joining has been verified by both sides."
      : "Your response was recorded successfully.",
    data: { application: formatApplicationCard(application) },
  });
});

export const updateMyInterviewCoordination = asyncHandler(async (req, res) => {
  const action = String(req.body?.action || "").trim().toLowerCase();
  const note = normalizeInterviewNote(req.body?.note);
  if (!CANDIDATE_INTERVIEW_ACTIONS.includes(action)) {
    throw new ApiError(400, "Choose a valid interview response.");
  }

  const application = await Application.findOne({
    _id: req.params.applicationId,
    candidateUser: req.user._id,
  });
  if (!application) throw new ApiError(404, "Application not found.");
  const interview = application.interview;
  if (!interview?.scheduledAt || interview.status === "cancelled") {
    throw new ApiError(409, "There is no active interview to update.");
  }

  const now = new Date();
  const responseStatuses = {
    confirm: "confirmed",
    request_reschedule: "reschedule_requested",
    cannot_attend: "cannot_attend",
    need_location_help: "location_help",
  };
  const attendanceStatuses = {
    attended: "attended",
    recruiter_did_not_attend: "recruiter_no_show",
    interview_postponed: "postponed",
  };

  if (responseStatuses[action]) {
    if (["request_reschedule", "cannot_attend", "need_location_help"].includes(action) && !note) {
      throw new ApiError(400, "Add a short note so the recruiter can help you.");
    }
    interview.candidateResponse = {
      status: responseStatuses[action],
      note,
      respondedAt: now,
      scheduleVersion: interview.scheduleVersion || 1,
    };
  } else {
    if (now < new Date(interview.scheduledAt)) {
      throw new ApiError(409, "Attendance can be recorded after the interview start time.");
    }
    if (interview.attendance?.candidate?.status && interview.attendance.candidate.status !== "pending") {
      throw new ApiError(409, "Your attendance is already recorded. Contact support if it needs correction.");
    }
    interview.attendance ||= {};
    interview.attendance.candidate = {
      status: attendanceStatuses[action],
      note,
      recordedAt: now,
    };
  }

  interview.coordinationStatus = deriveInterviewCoordinationStatus(interview);
  if (interview.coordinationStatus === "completed") {
    interview.status = "completed";
    interview.completedAt ||= now;
  }
  application.timeline.push({
    status: application.status,
    label: responseStatuses[action] ? "Candidate Interview Response" : "Candidate Attendance Recorded",
    note: note || action.replaceAll("_", " "),
    at: now,
    by: req.user._id,
  });
  application.markModified("interview");
  await application.save();

  if (application.recruiter) {
    await createNotification({
      recipient: application.recruiter,
      type: "application_status_updated",
      title: "Candidate updated the interview",
      message: `${application.candidateSnapshot?.name || "The candidate"} recorded ${action.replaceAll("_", " ")} for ${application.jobSnapshot?.title || "the interview"}.`,
      entityType: "application",
      entityId: application._id,
      actionUrl: `/recruiter/applications/${application._id}`,
      eventCode: interview.coordinationStatus === "disputed" ? "INTERVIEW_ATTENDANCE_DISPUTED" : "INTERVIEW_COORDINATION_UPDATED",
      eventData: { status: interview.coordinationStatus },
    });
  }

  res.status(200).json({
    success: true,
    message: interview.coordinationStatus === "disputed"
      ? "Your update was recorded. The support team can review the different attendance records."
      : "Your interview update was recorded successfully.",
    data: { application: formatApplicationCard(application) },
  });
});

export const getMyApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.applicationId,
    candidateUser: req.user._id,
  }).lean();

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      application: formatApplicationCard(application),
    },
  });
});

export const getMyJobApplicationStatus = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    job: req.params.jobId,
    candidateUser: req.user._id,
  }).select("_id status");

  res.status(200).json({
    success: true,
    data: {
      applied: Boolean(application),
      applicationId: application?._id || null,
      status: application?.status || null,
    },
  });
});
