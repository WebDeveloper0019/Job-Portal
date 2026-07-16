import mongoose from "mongoose";

const schema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  status: { type: String, enum: ["subscribed", "unsubscribed"], default: "subscribed", index: true },
  consent: {
    accepted: { type: Boolean, required: true },
    acceptedAt: { type: Date, required: true },
    policyVersion: { type: String, required: true, trim: true, maxlength: 40 },
    source: { type: String, enum: ["footer"], default: "footer" },
    ipAddress: { type: String, trim: true, maxlength: 80 },
    userAgent: { type: String, trim: true, maxlength: 500 },
  },
  unsubscribedAt: Date,
}, { timestamps: true });

export default mongoose.model("NewsletterSubscription", schema);
