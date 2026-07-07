import mongoose from "mongoose";

const adminPasskeyChallengeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ["registration", "login"],
      required: true,
      index: true,
    },
    challenge: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  { timestamps: true }
);

adminPasskeyChallengeSchema.index({ user: 1, purpose: 1 }, { unique: true });

const AdminPasskeyChallenge = mongoose.model(
  "AdminPasskeyChallenge",
  adminPasskeyChallengeSchema
);

export default AdminPasskeyChallenge;
