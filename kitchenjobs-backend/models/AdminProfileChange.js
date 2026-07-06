import mongoose from "mongoose";

const adminProfileChangeSchema = new mongoose.Schema(
  {
    adminUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    currentEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    currentPhone: {
      type: String,
      required: true,
      trim: true,
    },
    pendingEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    pendingPhone: {
      type: String,
      required: true,
      trim: true,
    },
    emailOtpHash: {
      type: String,
      required: true,
      select: false,
    },
    phoneOtpHash: {
      type: String,
      required: true,
      select: false,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

adminProfileChangeSchema.index({ adminUser: 1, createdAt: -1 });

const AdminProfileChange = mongoose.model(
  "AdminProfileChange",
  adminProfileChangeSchema
);

export default AdminProfileChange;
