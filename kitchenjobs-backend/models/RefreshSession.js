import mongoose from "mongoose";

const refreshSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    familyId: {
      type: String,
      required: true,
      index: true,
    },
    tokenVersion: {
      type: Number,
      required: true,
      default: 0,
    },
    userAgent: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    ip: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    revokedAt: {
      type: Date,
      default: null,
      index: true,
    },
    replacedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RefreshSession",
      default: null,
    },
    rotationId: {
      type: String,
      default: null,
      select: false,
    },
    rotationStartedAt: {
      type: Date,
      default: null,
      select: false,
    },
    rotatedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RefreshSession",
      default: undefined,
      unique: true,
      sparse: true,
    },
  },
  { timestamps: true }
);

const RefreshSession = mongoose.model("RefreshSession", refreshSessionSchema);

export default RefreshSession;
