import mongoose from "mongoose";
import {
  hashPassword,
  verifyPassword,
} from "../utils/passwordSecurity.js";

const consentDecisionSchema = new mongoose.Schema({
  accepted: { type: Boolean, default: false },
  decidedAt: { type: Date, required: true },
  acceptedAt: Date,
  policyVersion: { type: String, required: true, trim: true, maxlength: 40 },
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["candidate", "recruiter", "admin"],
      required: true,
      default: "candidate",
    },

    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: 80,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },

    passwordAlreadyHashed: {
      type: Boolean,
      default: false,
      select: false,
    },

    hasLocalPassword: {
      type: Boolean,
      default: false,
    },

    temporaryPasswordHash: {
      type: String,
      select: false,
    },

    temporaryPasswordExpiresAt: {
      type: Date,
      select: false,
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },

    avatar: {
      type: String,
      trim: true,
    },

    avatarKey: {
      type: String,
      trim: true,
      select: false,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    emailOtpVerified: {
      type: Boolean,
      default: false,
    },

    isPhoneVerified: {
      type: Boolean,
      default: false,
    },

    consents: {
      terms: { type: consentDecisionSchema },
      contactByPhoneAndEmail: { type: consentDecisionSchema },
      jobAlertsAndNewsletter: { type: consentDecisionSchema },
      registrationSource: { type: String, enum: ["phone_otp", "google"], default: "phone_otp" },
      recordedAt: Date,
      ipAddress: { type: String, trim: true, maxlength: 80 },
      userAgent: { type: String, trim: true, maxlength: 500 },
    },

    adminTwoFactorEnabled: {
      type: Boolean,
      default: false,
      select: false,
    },

    adminTwoFactorMethod: {
      type: String,
      enum: ["sms", "authenticator", "passkey"],
      default: "sms",
      select: false,
    },

    adminTwoFactorMethods: {
      type: [String],
      enum: ["sms", "authenticator", "passkey"],
      default: undefined,
      select: false,
    },

    adminTotpSecret: {
      type: String,
      trim: true,
      select: false,
    },

    status: {
      type: String,
      enum: ["active", "blocked", "pending_deletion", "deleted"],
      default: "active",
    },

    trustSafety: {
      warningCount: { type: Number, min: 0, default: 0 },
      postingRestrictedUntil: Date,
      blockedUntil: Date,
      blockType: { type: String, enum: ["temporary", "permanent"] },
      reason: { type: String, trim: true, maxlength: 500 },
      lastActionAt: Date,
      lastActionBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },

    deletionRequestedAt: {
      type: Date,
      default: undefined,
    },

    deletionScheduledAt: {
      type: Date,
      default: undefined,
      index: true,
    },

    deletionCancelledAt: {
      type: Date,
      default: undefined,
    },

    deletionReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    deletionRequestedBy: {
      type: String,
      enum: ["self", "admin"],
      default: undefined,
    },
    deletionRequestedByAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: undefined,
    },
    deletionPreviousState: {
      profileVisibility: {
        type: String,
        enum: ["public", "only_applied_jobs", "private"],
      },
      openToWork: Boolean,
      recruiterJobs: [{
        job: { type: mongoose.Schema.Types.ObjectId, ref: "Job" },
        status: { type: String, enum: ["draft", "active", "paused", "closed", "expired"] },
      }],
      recruiterCompanies: [{
        company: { type: mongoose.Schema.Types.ObjectId, ref: "Company" },
        visibility: { type: String, enum: ["public", "hidden"] },
      }],
    },
    deletionProcessingAt: {
      type: Date,
      default: undefined,
      index: true,
    },
    deletionCompletedAt: {
      type: Date,
      default: undefined,
    },
    deletionFailure: {
      type: String,
      trim: true,
      maxlength: 500,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  if (this.passwordAlreadyHashed) {
    this.passwordAlreadyHashed = false;
    return;
  }

  this.password = await hashPassword(this.password);
});

userSchema.methods.comparePassword = async function (password) {
  return verifyPassword(password, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;

