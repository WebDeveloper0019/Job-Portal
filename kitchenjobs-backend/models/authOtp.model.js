import mongoose from "mongoose";

const authOtpSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ["login", "reset_password", "phone_verification"],
      required: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

authOtpSchema.index({ purpose: 1, phone: 1 }, { unique: true });

const AuthOtp = mongoose.model("AuthOtp", authOtpSchema);

export default AuthOtp;
