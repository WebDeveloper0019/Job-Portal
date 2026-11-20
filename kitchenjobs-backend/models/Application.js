import mongoose from "mongoose";

const applicationTimelineSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      trim: true,
    },
    label: { type: String, required: true, trim: true },
    note: { type: String, trim: true, maxlength: 500 },
    at: { type: Date, default: Date.now },
    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["scheduled", "rescheduled", "cancelled", "completed"],
      default: "scheduled",
    },
    scheduledAt: Date,
    mode: {
      type: String,
      enum: ["online", "in_person", "phone"],
    },
    location: { type: String, trim: true },
    meetingLink: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    contactName: { type: String, trim: true, maxlength: 120 },
    contactInstructions: { type: String, trim: true, maxlength: 500 },
    scheduleVersion: { type: Number, min: 1, default: 1 },
    coordinationStatus: {
      type: String,
      enum: [
        "awaiting_confirmation",
        "rescheduled",
        "confirmed",
        "reschedule_requested",
        "cannot_attend",
        "location_help",
        "attendance_pending_confirmation",
        "completed",
        "candidate_no_show",
        "recruiter_no_show",
        "postponed",
        "disputed",
        "cancelled",
      ],
      default: "awaiting_confirmation",
      index: true,
    },
    candidateResponse: {
      status: {
        type: String,
        enum: ["pending", "confirmed", "reschedule_requested", "cannot_attend", "location_help"],
        default: "pending",
      },
      note: { type: String, trim: true, maxlength: 500 },
      respondedAt: Date,
      scheduleVersion: { type: Number, min: 1 },
    },
    attendance: {
      candidate: {
        status: {
          type: String,
          enum: ["pending", "attended", "candidate_no_show", "recruiter_no_show", "postponed"],
          default: "pending",
        },
        note: { type: String, trim: true, maxlength: 500 },
        recordedAt: Date,
      },
      recruiter: {
        status: {
          type: String,
          enum: ["pending", "attended", "candidate_no_show", "recruiter_no_show", "postponed"],
          default: "pending",
        },
        privateNote: { type: String, trim: true, maxlength: 1000 },
        recordedAt: Date,
        recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    },
    scheduleHistory: [
      {
        _id: false,
        scheduledAt: Date,
        mode: { type: String, enum: ["online", "in_person", "phone"] },
        location: { type: String, trim: true, maxlength: 300 },
        meetingLink: { type: String, trim: true, maxlength: 500 },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
    ],
    cancellationReason: { type: String, trim: true, maxlength: 500 },
    cancelledAt: Date,
    rescheduledAt: Date,
    completedAt: Date,
    feedback: {
      rating: { type: Number, min: 0, max: 5, default: 0 },
      recommendation: {
        type: String,
        enum: ["", "strong_hire", "hire", "hold", "reject"],
        default: "",
      },
      notes: { type: String, trim: true, maxlength: 1500 },
      strengths: { type: String, trim: true, maxlength: 1000 },
      concerns: { type: String, trim: true, maxlength: 1000 },
      submittedAt: Date,
      submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },
    reminderSentAt: Date,
    reminder24SentAt: Date,
    reminder2SentAt: Date,
    followupSentAt: Date,
  },
  { _id: false }
);

const applicationAnswerSchema = new mongoose.Schema(
  {
    questionId: { type: String, trim: true },
    question: { type: String, trim: true, maxlength: 300 },
    type: {
      type: String,
      enum: [
        "short_text",
        "long_text",
        "yes_no",
        "single_select",
        "multi_select",
        "number",
        "date",
      ],
      default: "short_text",
    },
    answer: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const placementHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, maxlength: 80 },
    actorRole: { type: String, enum: ["candidate", "recruiter", "system"], required: true },
    note: { type: String, trim: true, maxlength: 500 },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
      index: true,
    },
    priorityApplication: { type: Boolean, default: false, index: true },
    candidatePlanAtApply: { type: String, enum: ["free", "pro", "premium"], default: "free" },
    candidateUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
      index: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },
    status: {
      type: String,
      enum: [
        "applied",
        "viewed",
        "under_review",
        "shortlisted",
        "interview_scheduled",
        "hired",
        "rejected",
        "withdrawn",
      ],
      default: "applied",
      index: true,
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    screeningAnswers: [applicationAnswerSchema],
    jobSnapshot: {
      title: String,
      slug: String,
      companyName: String,
      companyLogo: String,
      location: String,
      jobType: String,
      salary: String,
      experience: String,
    },
    candidateSnapshot: {
      name: String,
      email: String,
      phone: String,
      headline: String,
      currentCity: String,
      totalExperienceMonths: Number,
      skills: [String],
    },
    resumeSnapshot: {
      url: String,
      publicId: String,
      originalName: String,
      fileType: String,
      size: Number,
      uploadedAt: Date,
      aiAssisted: { type: Boolean, default: false },
    },
    recruiterActivity: {
      lastViewedAt: Date,
      lastActionAt: Date,
      lastActionLabel: String,
    },
    responseTracking: {
      firstViewedAt: Date,
      firstRespondedAt: Date,
      closedAt: Date,
      reminder24SentAt: Date,
      reminder48SentAt: Date,
    },
    recruiterDecision: {
      reasonCode: {
        type: String,
        enum: [
          "hired",
          "position_filled",
          "skills_mismatch",
          "experience_mismatch",
          "availability_mismatch",
          "location_mismatch",
          "compensation_mismatch",
          "hiring_cancelled",
          "requirement_changed",
          "no_suitable_candidate",
          "closed_without_hiring",
          "other",
        ],
      },
      candidateMessage: { type: String, trim: true, maxlength: 500 },
      messageCustomized: { type: Boolean, default: false },
      internalNote: { type: String, trim: true, maxlength: 1000 },
      decidedAt: Date,
      decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      source: { type: String, enum: ["application_action", "job_closure"] },
    },
    placementOutcome: {
      status: {
        type: String,
        enum: [
          "not_started",
          "offer_sent",
          "offer_accepted",
          "offer_declined",
          "joining_scheduled",
          "candidate_confirmed",
          "recruiter_confirmed",
          "verified",
          "did_not_join",
          "offer_withdrawn",
          "disputed",
        ],
        default: "not_started",
      },
      offer: {
        joiningDate: Date,
        candidateMessage: { type: String, trim: true, maxlength: 500 },
        privateRecruiterNote: { type: String, trim: true, maxlength: 1000 },
        sentAt: Date,
        sentBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
      candidateResponse: {
        status: { type: String, enum: ["pending", "accepted", "declined", "details_incorrect"], default: "pending" },
        note: { type: String, trim: true, maxlength: 500 },
        respondedAt: Date,
      },
      candidateJoining: {
        status: { type: String, enum: ["pending", "joined", "postponed", "not_joined", "employer_did_not_honour"], default: "pending" },
        note: { type: String, trim: true, maxlength: 500 },
        confirmedAt: Date,
      },
      recruiterJoining: {
        status: { type: String, enum: ["pending", "joined", "postponed", "not_joined"], default: "pending" },
        privateNote: { type: String, trim: true, maxlength: 1000 },
        confirmedAt: Date,
        confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      },
      withdrawnAt: Date,
      verifiedAt: Date,
      disputedAt: Date,
      history: [placementHistorySchema],
    },
    interview: interviewSchema,
    timeline: [applicationTimelineSchema],
    appliedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    privacyAnonymizedAt: {
      type: Date,
      index: true,
    },
  },
  { timestamps: true }
);

applicationSchema.index({ candidate: 1, job: 1 }, { unique: true });
applicationSchema.index({ candidateUser: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ candidateUser: 1, "jobSnapshot.jobType": 1, appliedAt: -1 });
applicationSchema.index({ job: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ recruiter: 1, status: 1, appliedAt: -1 });
applicationSchema.index({ recruiter: 1, status: 1, appliedAt: 1, "responseTracking.firstRespondedAt": 1 });
applicationSchema.index({ "recruiterDecision.source": 1, "recruiterDecision.decidedAt": -1 });
applicationSchema.index({ "placementOutcome.status": 1, "placementOutcome.offer.sentAt": -1 });
applicationSchema.index({ "interview.coordinationStatus": 1, "interview.scheduledAt": -1 });

const Application = mongoose.model("Application", applicationSchema);

export default Application;
