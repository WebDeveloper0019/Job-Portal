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
        "other",
      ],
      default: "other",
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
    verification: {
      status: {
        type: String,
        enum: ["not_started", "pending", "verified", "rejected"],
        default: "not_started",
      },
      companyLegalName: { type: String, trim: true },
      registrationNumber: { type: String, trim: true },
      designation: { type: String, trim: true },
      website: { type: String, trim: true },
      address: {
        line1: { type: String, trim: true },
        line2: { type: String, trim: true },
        city: { type: String, trim: true },
        state: { type: String, trim: true },
        country: { type: String, trim: true, default: "India" },
        pincode: { type: String, trim: true },
      },
      documents: [
        {
          url: String,
          key: String,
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
      availableJobCredits: { type: Number, default: 1, min: 0 },
      activeJobLimit: { type: Number, default: 1, min: 0 },
      featuredJobCredits: { type: Number, default: 0, min: 0 },
      candidateUnlocks: { type: Number, default: 0, min: 0 },
      aiCredits: { type: Number, default: 0, min: 0 },
      endorsementCredits: { type: Number, default: 0, min: 0 },
      interviewCredits: { type: Number, default: 0, min: 0 },
      jobDurationDays: { type: Number, default: 15, min: 1 },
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
      cancellation: {
        status: {
          type: String,
          enum: ["none", "requested", "approved", "rejected"],
          default: "none",
        },
        reason: { type: String, trim: true, maxlength: 500 },
        requestedAt: Date,
        resolvedAt: Date,
        resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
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
