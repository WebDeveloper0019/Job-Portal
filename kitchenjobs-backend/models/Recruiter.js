import mongoose from "mongoose";

const recruiterProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },
    accountMode: {
      type: String,
      enum: ["normal", "enterprise", "agency"],
      default: "normal",
    },
    companyName: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    companySlug: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    companyLogo: {
      url: String,
      key: String,
    },
    industry: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Hospitality",
    },
    businessType: {
      type: String,
      enum: [
        "hotel",
        "restaurant",
        "cloud_kitchen",
        "cafe_bakery",
        "catering",
        "hospitality_group",
        "recruitment_agency",
        "other",
      ],
    },
    website: { type: String, trim: true },
    socialLinks: {
      linkedin: { type: String, trim: true },
      instagram: { type: String, trim: true },
      facebook: { type: String, trim: true },
      twitter: { type: String, trim: true },
    },
    description: { type: String, trim: true, maxlength: 2000 },
    contactPerson: {
      name: { type: String, trim: true },
      designation: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      phone: { type: String, trim: true },
    },
    address: {
      line1: { type: String, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      country: { type: String, trim: true, default: "India" },
      pincode: { type: String, trim: true },
    },
    onboarding: {
      hiringModeSelected: { type: Boolean, default: false },
      verificationSubmitted: { type: Boolean, default: false },
      requiredProfileCompleted: { type: Boolean, default: false },
      completedAt: Date,
    },
    verification: {
      verificationMethod: {
        type: String,
        enum: ["gstin", "manual"],
        default: "manual",
      },
      status: {
        type: String,
        enum: ["not_started", "pending", "verified", "rejected"],
        default: "not_started",
      },
      updateAllowed: { type: Boolean, default: false },
      updateAllowedAt: Date,
      updateAllowedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      companyName: { type: String, trim: true },
      companyLegalName: { type: String, trim: true },
      registrationNumber: { type: String, trim: true },
      designation: { type: String, trim: true },
      website: { type: String, trim: true },
      socialLinks: {
        linkedin: { type: String, trim: true },
        instagram: { type: String, trim: true },
        facebook: { type: String, trim: true },
        twitter: { type: String, trim: true },
      },
      address: {
        line1: { type: String, trim: true },
        line2: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        country: { type: String, trim: true, default: "India" },
        countryCode: { type: String, trim: true, uppercase: true, default: "IN" },
        pincode: { type: String, trim: true },
      },
      gstLookup: {
        provider: { type: String, enum: ["gstverify"] },
        gstin: { type: String, trim: true, uppercase: true },
        legalName: { type: String, trim: true },
        tradeName: { type: String, trim: true },
        status: { type: String, trim: true },
        constitution: { type: String, trim: true },
        taxpayerType: { type: String, trim: true },
        registrationDate: { type: String, trim: true },
        state: { type: String, trim: true },
        pan: { type: String, trim: true, uppercase: true },
        address: { type: String, trim: true },
        natureOfBusiness: [{ type: String, trim: true }],
        providerCached: { type: Boolean, default: false },
        verifiedAt: Date,
      },
      documents: [
        {
          url: String,
          key: String,
          documentType: {
            type: String,
            enum: [
              "registration",
              "license",
              "authorization",
              "address_proof",
              "other",
            ],
            default: "other",
          },
          originalName: String,
          fileType: String,
          size: Number,
          uploadedAt: Date,
        },
      ],
      submittedAt: Date,
      verifiedAt: Date,
      rejectionReason: String,
    },
    plan: {
      name: { type: String, default: "Free" },
      billingCycle: { type: String, enum: ["free", "monthly", "annual"], default: "free" },
      availableJobCredits: { type: Number, default: 1, min: 0 },
      activeJobLimit: { type: Number, default: 1, min: 0 },
      featuredJobCredits: { type: Number, default: 0, min: 0 },
      candidateUnlocks: { type: Number, default: 0, min: 0 },
      resumeSearchCredits: { type: Number, default: 0, min: 0 },
      aiCredits: { type: Number, default: 0, min: 0 },
      endorsementCredits: { type: Number, default: 0, min: 0 },
      interviewCredits: { type: Number, default: 0, min: 0 },
      jobDurationDays: { type: Number, default: 15, min: 1 },
      customScreeningQuestionsPerJob: { type: Number, default: 0, min: 0, max: 15 },
      analyticsLevel: {
        type: String,
        enum: ["basic", "advanced", "enterprise"],
        default: "basic",
      },
      expiresAt: Date,
      sourceTransactionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "RecruiterTransaction",
      },
      appliedTransactionIds: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "RecruiterTransaction",
      }],
      cancellation: {
        status: {
          type: String,
          enum: ["none", "requested", "approved", "rejected", "cancelled"],
          default: "none",
        },
        reason: { type: String, trim: true, maxlength: 500 },
        requestedAt: Date,
        resolvedAt: Date,
        resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        effectiveAt: Date,
        resolution: {
          type: String,
          enum: ["one_time_plan_expires"],
        },
      },
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewsCount: { type: Number, default: 0, min: 0 },
    profileCompletion: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

recruiterProfileSchema.index({ companyName: "text", industry: "text" });
recruiterProfileSchema.index({ "address.city": 1 });
recruiterProfileSchema.index({ "verification.status": 1 });

const Recruiter = mongoose.model("Recruiter", recruiterProfileSchema);

export default Recruiter;
