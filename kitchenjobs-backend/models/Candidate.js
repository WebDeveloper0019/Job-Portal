import mongoose from "mongoose";

import { liveLocales, defaultLocale } from "../config/localeRegistry.js";

const educationSchema = new mongoose.Schema(
  {
    level: {
      type: String,
      enum: [
        "10th",
        "12th",
        "diploma",
        "degree",
        "post_graduate",
        "certification",
        "other",
      ],
      default: "other",
    },
    course: { type: String, trim: true, maxlength: 120 },
    board: { type: String, trim: true, maxlength: 160 },
    university: { type: String, trim: true, maxlength: 160 },
    institute: { type: String, trim: true, maxlength: 160 },
    city: { type: String, trim: true, maxlength: 80 },
    startYear: Number,
    endYear: Number,
    score: { type: String, trim: true, maxlength: 40 },
    currentlyStudying: { type: Boolean, default: false },
  },
  { _id: true, timestamps: true }
);

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    company: { type: String, trim: true, maxlength: 160 },
    reportingTo: { type: String, trim: true, maxlength: 160 },
    city: { type: String, trim: true, maxlength: 80 },
    startDate: Date,
    endDate: Date,
    currentlyWorking: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: true, timestamps: true }
);

const resumeEntrySchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 160 },
    company: { type: String, trim: true, maxlength: 180 },
    department: { type: String, trim: true, maxlength: 120 },
    city: { type: String, trim: true, maxlength: 100 },
    startDate: { type: String, trim: true, maxlength: 30 },
    endDate: { type: String, trim: true, maxlength: 30 },
    duration: { type: String, trim: true, maxlength: 80 },
    currentlyWorking: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 2000 },
    achievements: [{ type: String, trim: true, maxlength: 400 }],
    skills: [{ type: String, trim: true, maxlength: 80 }],
  },
  { _id: true }
);

const resumeEducationSchema = new mongoose.Schema(
  {
    course: { type: String, trim: true, maxlength: 160 },
    institute: { type: String, trim: true, maxlength: 180 },
    city: { type: String, trim: true, maxlength: 100 },
    year: { type: String, trim: true, maxlength: 40 },
  },
  { _id: true }
);

const resumeProjectSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 180 },
    role: { type: String, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 2000 },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    date: { type: String, trim: true, maxlength: 40 },
    achievements: [{ type: String, trim: true, maxlength: 400 }],
  },
  { _id: true }
);

const resumeStudioDraftSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100 },
    headline: { type: String, trim: true, maxlength: 160 },
    city: { type: String, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 40 },
    email: { type: String, trim: true, maxlength: 160 },
    summary: { type: String, trim: true, maxlength: 2000 },
    skills: [{ type: String, trim: true, maxlength: 80 }],
    languages: [{ type: String, trim: true, maxlength: 80 }],
    experience: [resumeEntrySchema],
    internships: [resumeEntrySchema],
    education: [resumeEducationSchema],
    projects: [resumeProjectSchema],
    certifications: [{ type: String, trim: true, maxlength: 180 }],
    training: [{ type: String, trim: true, maxlength: 300 }],
    achievements: [{ type: String, trim: true, maxlength: 400 }],
    extracurricularActivities: [{ type: String, trim: true, maxlength: 400 }],
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true },
    publicId: { type: String, trim: true },
    originalName: { type: String, trim: true },
    fileType: { type: String, trim: true },
    size: Number,
    atsScore: { type: Number, min: 0, max: 100, default: 0 },
    views: { type: Number, default: 0 },
    downloads: { type: Number, default: 0 },
    uploadedAt: Date,
    studio: {
      templateId: {
        type: String,
        enum: ["classic", "compact", "modern", "minimal"],
        default: "classic",
      },
      status: {
        type: String,
        enum: ["draft", "completed", "downloaded"],
        default: "draft",
      },
      revision: { type: Number, min: 0, default: 0 },
      data: { type: resumeStudioDraftSchema, default: () => ({}) },
      savedAt: Date,
      downloadedAt: Date,
      aiAssisted: { type: Boolean, default: false },
      aiGeneratedAt: Date,
    },
  },
  { _id: false }
);

const jobPreferencesSchema = new mongoose.Schema(
  {
    preferredRoles: [{ type: String, trim: true, maxlength: 80 }],
    preferredLocations: [{ type: String, trim: true, maxlength: 80 }],
    preferredIndustries: [{ type: String, trim: true, maxlength: 80 }],
    expectedSalaryMin: { type: Number, min: 0, max: 12000000 },
    expectedSalaryMax: {
      type: Number,
      min: 0,
      max: 12000000,
      validate: {
        validator(value) {
          return (
            value === undefined ||
            this.expectedSalaryMin === undefined ||
            value >= this.expectedSalaryMin
          );
        },
        message: "Maximum expected salary must be higher than minimum expected salary.",
      },
    },
    salaryPeriod: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    currentSalaryPeriod: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    jobTypes: [
      {
        type: String,
        enum: ["full_time", "part_time", "internship", "contract", "freelance", "temporary"],
      },
    ],
    shiftTypes: [
      {
        type: String,
        enum: ["day", "morning", "evening", "night", "rotational", "split", "flexible"],
      },
    ],
    availableFrom: Date,
    willingToRelocate: { type: Boolean, default: false },
    preferredWorkplaces: [{ type: String, trim: true, maxlength: 80 }],
    currentSalary: { type: Number, min: 0, max: 12000000 },
    noticePeriod: { type: String, trim: true, maxlength: 60 },
    availabilityStatus: {
      type: String,
      enum: ["actively_looking", "open_to_offers", "not_looking"],
      default: "actively_looking",
    },
    openToLiveIn: { type: Boolean, default: false },
  },
  { _id: false }
);


const avatarReviewSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
      index: true,
    },
    pendingKey: { type: String, trim: true, select: false },
    pendingOriginalName: { type: String, trim: true, maxlength: 180 },
    pendingContentType: { type: String, trim: true, maxlength: 80 },
    pendingSize: { type: Number, min: 0 },
    uploadedAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    rejectionReason: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const candidateSettingsSchema = new mongoose.Schema(
  {
    profileVisibility: {
      type: String,
      enum: ["public", "only_applied_jobs", "private"],
      default: "public",
    },
    emailNotifications: { type: Boolean, default: true },
    whatsappNotifications: { type: Boolean, default: true },
    emailJobAlertsConsent: { type: Boolean, default: false },
    emailJobAlertsConsentedAt: Date,
    whatsappJobAlertsConsent: { type: Boolean, default: false },
    whatsappJobAlertsConsentedAt: Date,
    jobAlertReminderHours: { type: Number, min: 1, max: 720, default: 24 },
    timezone: { type: String, trim: true, maxlength: 80, default: "Asia/Kolkata" },
    uiLanguage: {
      type: String,
      enum: liveLocales,
      default: defaultLocale,
    },
    uiLanguageConfirmationRequired: { type: Boolean, default: false },
    uiLanguageConfirmedAt: Date,
    smsNotifications: { type: Boolean, default: true },
    jobAlerts: { type: Boolean, default: true },
    recruiterMessages: { type: Boolean, default: true },
    aiProcessingConsent: { type: Boolean, default: false },
    aiProcessingConsentedAt: Date,
    aiProcessingPolicyVersion: {
      type: String,
      trim: true,
      maxlength: 40,
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    role: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1200 },
    url: { type: String, trim: true, maxlength: 500 },
    skills: [{ type: String, trim: true, maxlength: 60 }],
    startDate: Date,
    endDate: Date,
  },
  { _id: true, timestamps: true }
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    issuer: { type: String, trim: true, maxlength: 160 },
    credentialId: { type: String, trim: true, maxlength: 120 },
    credentialUrl: { type: String, trim: true, maxlength: 500 },
    issuedAt: Date,
    expiresAt: Date,
    doesNotExpire: { type: Boolean, default: false },
  },
  { _id: true, timestamps: true }
);

const workSampleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    type: {
      type: String,
      enum: ["portfolio", "menu", "photo", "video", "document", "website", "other"],
      default: "portfolio",
    },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    description: { type: String, trim: true, maxlength: 600 },
  },
  { _id: true, timestamps: true }
);

const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 800 },
    awardedBy: { type: String, trim: true, maxlength: 160 },
    awardedAt: Date,
  },
  { _id: true, timestamps: true }
);

const languageProficiencySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    level: {
      type: String,
      enum: ["basic", "conversational", "professional", "fluent", "native"],
      default: "conversational",
    },
  },
  { _id: true }
);

const candidatePlanSchema = new mongoose.Schema(
  {
    name: { type: String, enum: ["free", "pro", "premium"], default: "free" },
    billingCycle: { type: String, enum: ["free", "monthly", "yearly"], default: "free" },
    startedAt: Date,
    expiresAt: Date,
    sourceTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: "CandidateTransaction" },
    renewalReminderSentAt: Date,
    cancellation: {
      status: { type: String, enum: ["none", "requested", "cancelled"], default: "none" },
      reason: { type: String, trim: true, maxlength: 500 },
      requestedAt: Date,
      resolvedAt: Date,
      effectiveAt: Date,
      resolution: {
        type: String,
        enum: ["one_time_plan_expires"],
      },
    },
  },
  { _id: false }
);

const resumePrintUsageSchema = new mongoose.Schema(
  {
    periodStart: Date,
    count: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const candidateAiUsageSchema = new mongoose.Schema(
  {
    periodStart: Date,
    total: { type: Number, min: 0, default: 0 },
    resumeDraft: { type: Number, min: 0, default: 0 },
    coverLetter: { type: Number, min: 0, default: 0 },
    interviewPrep: { type: Number, min: 0, default: 0 },
    careerGuidance: { type: Number, min: 0, default: 0 },
    reservations: {
      type: [
        new mongoose.Schema(
          {
            id: { type: String, required: true, maxlength: 80 },
            tool: {
              type: String,
              required: true,
              enum: ["resumeDraft", "coverLetter", "interviewPrep", "careerGuidance"],
            },
            createdAt: { type: Date, required: true },
            expiresAt: { type: Date, required: true },
          },
          { _id: false }
        ),
      ],
      default: () => [],
    },
  },
  { _id: false }
);

const candidateSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    headline: { type: String, trim: true, maxlength: 140 },
    currentCity: { type: String, trim: true, maxlength: 80 },
    country: { type: String, trim: true, maxlength: 80, default: "India" },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer_not_to_say"],
    },
    dateOfBirth: Date,
    totalExperienceMonths: { type: Number, min: 0, default: 0 },
    skills: [{ type: String, trim: true, maxlength: 60 }],
    languages: [{ type: String, trim: true, maxlength: 40 }],
    languageProficiencies: [languageProficiencySchema],
    hospitalityDepartments: [{ type: String, trim: true, maxlength: 80 }],
    cuisineSpecializations: [{ type: String, trim: true, maxlength: 80 }],
    certificates: [{ type: String, trim: true, maxlength: 120 }],
    certifications: [certificationSchema],
    projects: [projectSchema],
    workSamples: [workSampleSchema],
    achievements: [achievementSchema],
    englishLevel: {
      type: String,
      enum: ["", "basic", "good", "fluent"],
      default: "",
    },
    bio: { type: String, trim: true, maxlength: 1000 },
    openToWork: { type: Boolean, default: true },
    profileCompletion: { type: Number, min: 0, max: 100, default: 0 },
    jobPreferences: {
      type: jobPreferencesSchema,
      default: () => ({}),
    },
    education: [educationSchema],
    experience: [experienceSchema],
    resume: {
      type: resumeSchema,
      default: () => ({}),
    },

    avatarReview: {
      type: avatarReviewSchema,
      default: () => ({ status: "none" }),
    },
    settings: {
      type: candidateSettingsSchema,
      default: () => ({}),
    },
    plan: {
      type: candidatePlanSchema,
      default: () => ({ name: "free", billingCycle: "free" }),
    },
    resumePrintUsage: {
      type: resumePrintUsageSchema,
      default: () => ({ count: 0 }),
    },
    resumeDailyUsage: {
      dayKey: { type: String, default: "" },
      pdfDownloads: { type: Number, min: 0, default: 0 },
      aiGenerations: { type: Number, min: 0, default: 0 },
    },
    applicationQuota: {
      dayKey: { type: String, default: "" },
      count: { type: Number, min: 0, default: 0 },
      resetsAt: Date,
      timeZone: String,
    },
    aiUsage: {
      type: candidateAiUsageSchema,
      default: () => ({ total: 0 }),
    },
  },
  { timestamps: true }
);

candidateSchema.index({ currentCity: 1 });
candidateSchema.index({ skills: 1 });
candidateSchema.index({ hospitalityDepartments: 1 });
candidateSchema.index({ cuisineSpecializations: 1 });
candidateSchema.index({ "jobPreferences.preferredRoles": 1 });
candidateSchema.index({ "jobPreferences.preferredLocations": 1 });
candidateSchema.index({ openToWork: 1, profileCompletion: -1 });
candidateSchema.index({ "avatarReview.status": 1, updatedAt: -1 });
candidateSchema.index({ "aiUsage.reservations.expiresAt": 1 });

// Upgrade existing unsupported preferences on unrelated saves; explicit invalid
// locale updates are still rejected by the settings controller.
candidateSchema.pre("validate", function () {
  if (!this.isNew && this.settings?.uiLanguage && !liveLocales.includes(this.settings.uiLanguage)) {
    this.settings.uiLanguage = defaultLocale;
    this.settings.uiLanguageConfirmationRequired = true;
  }
});

const Candidate = mongoose.model("Candidate", candidateSchema);

export default Candidate;


