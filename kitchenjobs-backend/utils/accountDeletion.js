import crypto from "crypto";
import mongoose from "mongoose";
import Application from "../models/Application.js";
import AuthOtp from "../models/authOtp.model.js";
import Candidate from "../models/Candidate.js";
import CandidateAssignment from "../models/CandidateAssignment.js";
import CandidateInvite from "../models/CandidateInvite.js";
import CandidateSavedSearch from "../models/CandidateSavedSearch.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import Company from "../models/Company.js";
import CompanyFollow from "../models/CompanyFollow.js";
import CompanyLocation from "../models/CompanyLocation.js";
import CompanyMembership from "../models/CompanyMembership.js";
import CompanyReview from "../models/CompanyReview.js";
import Complaint from "../models/Complaint.js";
import DeliveryLog from "../models/DeliveryLog.js";
import EmploymentEndorsement from "../models/EmploymentEndorsement.js";
import HiringConversation from "../models/HiringConversation.js";
import HiringMessage from "../models/HiringMessage.js";
import InvoiceDelivery from "../models/InvoiceDelivery.js";
import Job from "../models/Job.js";
import JobAlert from "../models/JobAlert.js";
import JobAlertQuota from "../models/JobAlertQuota.js";
import NewsletterSubscription from "../models/NewsletterSubscription.js";
import Notification from "../models/Notification.js";
import PendingRegistration from "../models/pendingRegistration.model.js";
import Recruiter from "../models/Recruiter.js";
import RecruiterCandidate from "../models/RecruiterCandidate.js";
import RecruiterOfferRecipient from "../models/RecruiterOfferRecipient.js";
import RecruiterSavedSearch from "../models/RecruiterSavedSearch.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import RefreshSession from "../models/RefreshSession.js";
import SavedJob from "../models/SavedJob.js";
import SupportTicket from "../models/SupportTicket.js";
import User from "../models/user.model.js";
import ApiError from "./ApiError.js";
import { hashPassword } from "./passwordSecurity.js";
import { deleteFromR2 } from "./r2Storage.js";
import { revokeUserRefreshSessions } from "./refreshSessions.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const PROCESSING_STALE_MS = 30 * 60 * 1000;

const cleanReason = (value) =>
  String(value || "")
    .replace(/[<>\r\n\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);

const deleteStorageObjects = async (items) => {
  const unique = [
    ...new Map(
      items
        .filter((item) => item?.key)
        .map((item) => [`${item.access || "private"}:${item.key}`, item])
    ).values(),
  ];
  const results = await Promise.allSettled(
    unique.map(({ key, access }) => deleteFromR2(key, { access }))
  );
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
};

const supportRetentionDays = () => {
  const value = Number(process.env.SUPPORT_TICKET_RETENTION_DAYS || 180);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 180;
};

const eraseRelatedOperationalData = async (user, now) => {
  const roleField = user.role === "candidate" ? "candidateUser" : "recruiterUser";
  const accountType = user.role === "candidate" ? "candidate" : "recruiter";
  const transactionModel = accountType === "candidate" ? CandidateTransaction : RecruiterTransaction;

  const [assignments, conversations, tickets, transactionIds] = await Promise.all([
    CandidateAssignment.find({ [roleField]: user._id }).select("attachment.key").lean(),
    HiringConversation.find({ [roleField]: user._id }).select("_id").lean(),
    SupportTicket.find({ user: user._id }).select("+messages.attachments.key").lean(),
    transactionModel.find({ user: user._id }).distinct("_id"),
  ]);

  await deleteStorageObjects([
    ...assignments.map((assignment) => ({ key: assignment.attachment?.key, access: "private" })),
    ...tickets.flatMap((ticket) => (ticket.messages || []).flatMap((message) =>
      (message.attachments || []).map((attachment) => ({ key: attachment.key, access: "private" }))
    )),
  ]);

  const conversationIds = conversations.map((conversation) => conversation._id);
  const anonymizeAt = new Date(now.getTime() + supportRetentionDays() * DAY_MS);
  await Promise.all([
    CandidateAssignment.deleteMany({ [roleField]: user._id }),
    CandidateInvite.deleteMany({ [roleField]: user._id }),
    HiringMessage.deleteMany({ conversation: { $in: conversationIds } }),
    HiringConversation.deleteMany({ _id: { $in: conversationIds } }),
    RecruiterOfferRecipient.deleteMany({ user: user._id }),
    InvoiceDelivery.updateMany(
      {
        accountType,
        transactionId: { $in: transactionIds },
        status: { $in: ["pending", "processing", "failed"] },
      },
      {
        $set: {
          status: "cancelled",
          recipient: "delivery-unavailable@privacy.invalid",
          cancelledAt: now,
          cancellationReason: "Account permanently deleted",
        },
        $unset: { lockedAt: 1, nextAttemptAt: 1, lastError: 1 },
      }
    ),
    SupportTicket.updateMany(
      { user: user._id },
      {
        $set: {
          status: "closed",
          closedAt: now,
          "requesterState.deliveryAvailable": false,
          "requesterState.deletedAt": now,
          "retention.anonymizeAt": anonymizeAt,
          "messages.$[].attachments": [],
        },
      }
    ),
  ]);
};

export const reconcileDeletedAccountData = async (userOrId, { now = new Date() } = {}) => {
  const userId = userOrId?._id || userOrId;
  const user = userOrId?.role
    ? userOrId
    : await User.findById(userId).select("role status");
  if (!user || user.status !== "deleted" || !["candidate", "recruiter"].includes(user.role)) {
    return false;
  }
  await eraseRelatedOperationalData(user, now);
  await DeliveryLog.updateMany(
    { recipientUser: user._id },
    { $set: { recipient: "deleted", metadata: {} } }
  );
  return true;
};

const assertRecruiterCanDelete = async (userId) => {
  const ownerMemberships = await CompanyMembership.find({
    user: userId,
    role: "owner",
    status: "active",
  })
    .select("company")
    .lean();
  if (!ownerMemberships.length) return [];

  const companyIds = [
    ...new Set(ownerMemberships.map(({ company }) => String(company))),
  ];
  const memberCounts = await CompanyMembership.aggregate([
    {
      $match: {
        company: {
          $in: companyIds.map((companyId) => new mongoose.Types.ObjectId(companyId)),
        },
        status: "active",
      },
    },
    { $group: { _id: "$company", count: { $sum: 1 } } },
  ]);
  const blockedCompanyIds = memberCounts
    .filter(({ count }) => count > 1)
    .map(({ _id }) => String(_id));
  if (blockedCompanyIds.length) {
    throw new ApiError(
      409,
      "Transfer ownership of every company with active team members before deleting this recruiter account.",
      {
        code: "COMPANY_OWNERSHIP_TRANSFER_REQUIRED",
        details: { companyIds: blockedCompanyIds },
      }
    );
  }
  return Company.find({ _id: { $in: companyIds } });
};

export const scheduleAccountDeletion = async ({
  userId,
  expectedRole,
  reason,
  now = new Date(),
  graceDays = 30,
  requestedBy = "self",
  requestedByAdmin,
}) => {
  const user = await User.findById(userId).select(
    "+tokenVersion +deletionFailure"
  );
  const allowedStatuses = requestedBy === "admin" ? ["active", "blocked"] : ["active"];
  if (!user || user.role !== expectedRole || !allowedStatuses.includes(user.status)) {
    throw new ApiError(404, "Account not found.");
  }
  const ownedCompanies = expectedRole === "recruiter"
    ? await assertRecruiterCanDelete(user._id)
    : [];

  let candidate;
  if (expectedRole === "candidate") {
    candidate = await Candidate.findOne({ user: user._id }).select(
      "openToWork settings.profileVisibility"
    );
  }

  let recruiterJobs = [];
  if (expectedRole === "recruiter") {
    const companyIds = ownedCompanies.map((company) => company._id);
    recruiterJobs = await Job.find({
      status: "active",
      $or: [
        { postedBy: user._id },
        ...(companyIds.length ? [{ companyId: { $in: companyIds } }] : []),
      ],
    }).select("_id status").lean();
  }

  const safeGraceDays = Math.max(1, Math.min(30, Number(graceDays) || 30));
  const deletionScheduledAt = new Date(now.getTime() + safeGraceDays * DAY_MS);
  user.deletionRequestedAt = now;
  user.deletionScheduledAt = deletionScheduledAt;
  user.deletionCancelledAt = undefined;
  user.deletionProcessingAt = undefined;
  user.deletionCompletedAt = undefined;
  user.deletionFailure = undefined;
  user.deletionReason = cleanReason(reason) || undefined;
  user.deletionRequestedBy = requestedBy === "admin" ? "admin" : "self";
  user.deletionRequestedByAdmin = requestedBy === "admin" ? requestedByAdmin : undefined;
  if (requestedBy === "admin") user.status = "pending_deletion";
  user.deletionPreviousState = candidate
    ? {
        profileVisibility: candidate.settings?.profileVisibility || "public",
        openToWork: candidate.openToWork !== false,
      }
    : expectedRole === "recruiter"
      ? {
          recruiterJobs: recruiterJobs.map((job) => ({ job: job._id, status: job.status })),
          recruiterCompanies: ownedCompanies.map((company) => ({
            company: company._id,
            visibility: company.visibility || "public",
          })),
        }
      : undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();

  if (candidate) {
    await Candidate.updateOne(
      { _id: candidate._id },
      {
        $set: {
          openToWork: false,
          "settings.profileVisibility": "private",
        },
      }
    );
  }
  if (expectedRole === "recruiter") {
    await Promise.all([
      recruiterJobs.length
        ? Job.updateMany({ _id: { $in: recruiterJobs.map((job) => job._id) } }, { $set: { status: "paused" } })
        : Promise.resolve(),
      ownedCompanies.length
        ? Company.updateMany({ _id: { $in: ownedCompanies.map((company) => company._id) } }, { $set: { visibility: "hidden" } })
        : Promise.resolve(),
    ]);
  }
  await revokeUserRefreshSessions(user._id);
  return { user, deletionScheduledAt };
};

export const cancelScheduledAccountDeletion = async (user) => {
  if (
    !user ||
    !["active", "pending_deletion"].includes(user.status) ||
    !user.deletionScheduledAt ||
    new Date(user.deletionScheduledAt) <= new Date()
  ) {
    return false;
  }

  if (user.role === "candidate") {
    const previous = user.deletionPreviousState || {};
    await Candidate.updateOne(
      { user: user._id },
      {
        $set: {
          openToWork: previous.openToWork !== false,
          "settings.profileVisibility":
            previous.profileVisibility || "public",
        },
      }
    );
  }

  if (user.role === "recruiter") {
    const previous = user.deletionPreviousState || {};
    const jobOperations = (previous.recruiterJobs || []).map((item) => ({
      updateOne: {
        filter: { _id: item.job, status: "paused" },
        update: { $set: { status: item.status || "active" } },
      },
    }));
    const companyOperations = (previous.recruiterCompanies || []).map((item) => ({
      updateOne: {
        filter: { _id: item.company, visibility: "hidden" },
        update: { $set: { visibility: item.visibility || "public" } },
      },
    }));
    await Promise.all([
      jobOperations.length ? Job.bulkWrite(jobOperations) : Promise.resolve(),
      companyOperations.length ? Company.bulkWrite(companyOperations) : Promise.resolve(),
    ]);
  }

  user.deletionCancelledAt = new Date();
  user.deletionRequestedAt = undefined;
  user.deletionScheduledAt = undefined;
  user.deletionProcessingAt = undefined;
  user.deletionFailure = undefined;
  user.deletionReason = undefined;
  user.deletionPreviousState = undefined;
  user.deletionRequestedBy = undefined;
  user.deletionRequestedByAdmin = undefined;
  user.status = "active";
  await user.save();
  return true;
};

const anonymizeApplications = async (userId, now) =>
  Application.updateMany(
    { candidateUser: userId },
    {
      $set: {
        candidateSnapshot: {
          name: "Deleted candidate",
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

const eraseCandidateData = async (user, now) => {
  const candidate = await Candidate.findOne({ user: user._id }).select(
    "+avatarReview.pendingKey"
  );

  await deleteStorageObjects([
    { key: candidate?.resume?.publicId, access: "private" },
    { key: candidate?.avatarReview?.pendingKey, access: "private" },
    { key: user.avatarKey, access: "public" },
  ]);

  await Promise.all([
    anonymizeApplications(user._id, now),
    SavedJob.deleteMany({ candidateUser: user._id }),
    CompanyFollow.deleteMany({ user: user._id }),
    JobAlert.deleteMany({ candidateUser: user._id }),
    JobAlertQuota.deleteMany({ candidateUser: user._id }),
    CandidateSavedSearch.deleteMany({ candidateUser: user._id }),
    CompanyReview.deleteMany({ candidateUser: user._id }),
    ...(candidate
      ? [RecruiterCandidate.deleteMany({ candidate: candidate._id })]
      : []),
    EmploymentEndorsement.deleteMany({ candidateUser: user._id }),
    Notification.deleteMany({ recipient: user._id }),
  ]);

  if (candidate) {
    await Candidate.updateOne(
      { _id: candidate._id },
      {
        $set: {
          headline: "",
          currentCity: "",
          country: "",
          totalExperienceMonths: 0,
          skills: [],
          languages: [],
          hospitalityDepartments: [],
          cuisineSpecializations: [],
          certificates: [],
          englishLevel: "",
          bio: "",
          openToWork: false,
          profileCompletion: 0,
          jobPreferences: {},
          education: [],
          experience: [],
          resume: {},
          avatarReview: { status: "none" },
          settings: {
            profileVisibility: "private",
            emailNotifications: false,
            whatsappNotifications: false,
            emailJobAlertsConsent: false,
            whatsappJobAlertsConsent: false,
            smsNotifications: false,
            jobAlerts: false,
            recruiterMessages: false,
            aiProcessingConsent: false,
          },
          plan: { name: "free", billingCycle: "free" },
          resumePrintUsage: { count: 0 },
          aiUsage: { total: 0 },
        },
        $unset: {
          gender: 1,
          dateOfBirth: 1,
        },
      },
    );
  }
};

const eraseRecruiterData = async (user) => {
  const ownedCompanies = await assertRecruiterCanDelete(user._id);
  const recruiter = await Recruiter.findOne({ user: user._id }).select(
    "+verification.documents.key"
  );

  await deleteStorageObjects([
    { key: recruiter?.companyLogo?.key, access: "public" },
    ...(recruiter?.verification?.documents || []).map((document) => ({
      key: document.key,
      access: "private",
    })),
    { key: user.avatarKey, access: "public" },
    ...ownedCompanies.flatMap((company) => [
      { key: company.logo?.key, access: "public" },
      { key: company.coverImage?.key, access: "public" },
      {
        key: company.coverImageReview?.pendingKey,
        access: "public",
      },
      ...(company.media || []).map((item) => ({
        key: item.key,
        access: "public",
      })),
    ]),
  ]);

  await Promise.all([
    RecruiterCandidate.deleteMany({ recruiterUser: user._id }),
    RecruiterSavedSearch.deleteMany({ recruiterUser: user._id }),
    EmploymentEndorsement.deleteMany({ recruiterUser: user._id }),
    CompanyMembership.updateMany(
      { user: user._id, role: { $ne: "owner" } },
      { $set: { status: "removed" } }
    ),
    Job.updateMany(
      {
        postedBy: user._id,
        $or: [{ companyId: { $exists: false } }, { companyId: null }],
      },
      { $set: { status: "closed", isFeatured: false, isUrgent: false } }
    ),
    Notification.deleteMany({ recipient: user._id }),
    ...ownedCompanies.flatMap((ownedCompany) => [
          Job.updateMany(
            { companyId: ownedCompany._id },
            { $set: { status: "closed", isFeatured: false, isUrgent: false } }
          ),
          CompanyFollow.deleteMany({ company: ownedCompany._id }),
          CompanyMembership.updateMany(
            { company: ownedCompany._id },
            { $set: { status: "removed" } }
          ),
          CompanyLocation.updateMany(
            { company: ownedCompany._id },
            {
              $set: {
                name: "Deleted location",
                status: "closed",
                address: { city: "Deleted", country: "India" },
                contact: {},
                cuisines: [],
                facilities: [],
              },
            }
          ),
          Company.updateOne(
            { _id: ownedCompany._id },
            {
              $set: {
                name: "Deleted company",
                slug: `deleted-company-${ownedCompany._id}`,
                legalName: "",
                headline: "",
                description: "",
                industry: "",
                businessType: "other",
                companySize: "",
                logo: {},
                coverImage: {},
                website: "",
                socialLinks: {},
                benefits: [],
                culture: [],
                media: [],
                coverImageReview: { status: "none" },
                headquarters: {},
                verification: {
                  status: "not_started",
                  method: "manual",
                },
                visibility: "hidden",
                moderationStatus: "suspended",
                profileCompletion: 0,
                metrics: {},
              },
              $unset: { foundedYear: 1 },
            }
          ),
        ]),
  ]);

  if (recruiter) {
    await Recruiter.updateOne(
      { _id: recruiter._id },
      {
        $set: {
          companyName: "Deleted recruiter",
          companySlug: `deleted-${recruiter._id}`,
          companyLogo: {},
          industry: "",
          businessType: "other",
          website: "",
          socialLinks: {},
          description: "",
          contactPerson: {},
          address: {},
          verification: {
            verificationMethod: "manual",
            status: "not_started",
            documents: [],
          },
          plan: {
            name: "Free",
            billingCycle: "free",
            availableJobCredits: 0,
            activeJobLimit: 0,
            featuredJobCredits: 0,
            candidateUnlocks: 0,
            resumeSearchCredits: 0,
            aiCredits: 0,
            endorsementCredits: 0,
            interviewCredits: 0,
            jobDurationDays: 15,
            customScreeningQuestionsPerJob: 0,
            analyticsLevel: "basic",
          },
          profileCompletion: 0,
        },
        $unset: { company: 1 },
      },
    );
  }
};

export const finalizeAccountDeletion = async (userOrId, { now = new Date() } = {}) => {
  const userId = userOrId?._id || userOrId;
  const user = await User.findById(userId).select(
    "+password +tokenVersion +googleId +avatarKey +deletionFailure"
  );
  if (!user || user.status === "deleted") return false;
  if (
    !["active", "pending_deletion"].includes(user.status) ||
    !user.deletionScheduledAt ||
    new Date(user.deletionScheduledAt) > now
  ) {
    return false;
  }

  try {
    if (user.role === "candidate") await eraseCandidateData(user, now);
    if (user.role === "recruiter") await eraseRecruiterData(user);
    await eraseRelatedOperationalData(user, now);

    const oldEmail = user.email;
    const oldPhone = user.phone;
    await Promise.all([
      AuthOtp.deleteMany({ user: user._id }),
      PendingRegistration.deleteMany({
        $or: [{ email: oldEmail }, ...(oldPhone ? [{ phone: oldPhone }] : [])],
      }),
      NewsletterSubscription.deleteMany({
        $or: [{ user: user._id }, { email: oldEmail }],
      }),
      RefreshSession.deleteMany({ user: user._id }),
      Complaint.updateMany(
        { complainant: user._id },
        {
          $set: {
            complainantName: "Deleted user",
            complainantEmail: "",
            complainantPhone: "",
          },
        }
      ),
      DeliveryLog.updateMany(
        { recipientUser: user._id },
        {
          $set: {
            recipient: "deleted",
            metadata: {},
          },
        }
      ),
    ]);

    const anonymizedId = String(user._id);
    const erasedPassword = await hashPassword(
      crypto.randomBytes(48).toString("base64url")
    );
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          status: "deleted",
          name: "Deleted user",
          email: `deleted+${anonymizedId}@privacy.invalid`,
          authProvider: "local",
          password: erasedPassword,
          isEmailVerified: false,
          emailOtpVerified: false,
          isPhoneVerified: false,
          hasLocalPassword: false,
          deletionCompletedAt: now,
          tokenVersion: Number(user.tokenVersion || 0) + 1,
        },
        $unset: {
          phone: 1,
          googleId: 1,
          temporaryPasswordHash: 1,
          temporaryPasswordExpiresAt: 1,
          avatar: 1,
          avatarKey: 1,
          deletionReason: 1,
          deletionPreviousState: 1,
          deletionProcessingAt: 1,
          deletionFailure: 1,
          deletionRequestedBy: 1,
          deletionRequestedByAdmin: 1,
          "consents.ipAddress": 1,
          "consents.userAgent": 1,
          trustSafety: 1,
        },
      }
    );
    return true;
  } catch (error) {
    await User.updateOne(
      { _id: user._id },
      {
        $unset: { deletionProcessingAt: 1 },
        $set: {
          deletionFailure: String(error?.message || error).slice(0, 500),
        },
      }
    ).catch(() => {});
    throw error;
  }
};

export const claimExpiredAccountDeletion = async ({ now = new Date() } = {}) =>
  User.findOneAndUpdate(
    {
      status: { $in: ["active", "pending_deletion"] },
      role: { $in: ["candidate", "recruiter"] },
      deletionScheduledAt: { $lte: now },
      $or: [
        { deletionProcessingAt: { $exists: false } },
        { deletionProcessingAt: null },
        {
          deletionProcessingAt: {
            $lte: new Date(now.getTime() - PROCESSING_STALE_MS),
          },
        },
      ],
    },
    {
      $set: { deletionProcessingAt: now },
      $unset: { deletionFailure: 1 },
    },
    { returnDocument: "after", sort: { deletionScheduledAt: 1 } }
  ).select("+avatarKey +deletionFailure");

export const resolveDeletionOnAuthentication = async (user) => {
  if (!user?.deletionScheduledAt) return "none";
  if (new Date(user.deletionScheduledAt) <= new Date()) {
    await finalizeAccountDeletion(user);
    return "deleted";
  }
  await cancelScheduledAccountDeletion(user);
  return "cancelled";
};
