import mongoose from "mongoose";

const authOtpSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ["login", "reset_password", "phone_verification", "email_verification"],
      index: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required() {
        return this.purpose !== "email_verification";
      },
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

authOtpSchema.index({ purpose: 1, phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } });
authOtpSchema.index({ purpose: 1, email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });

const AuthOtp = mongoose.model("AuthOtp", authOtpSchema);

export default AuthOtp;
