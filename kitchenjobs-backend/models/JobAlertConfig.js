import mongoose from "mongoose";

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: "default" },
  enabled: { type: Boolean, default: true },
  minimumScore: { type: Number, min: 0, max: 100, default: 65 },
  reminderDelayHours: { type: Number, min: 1, max: 720, default: 24 },
  maxWhatsappReminders: { type: Number, min: 0, max: 1, default: 1 },
  maxEmailsPerCandidatePerDay: { type: Number, min: 1, max: 100, default: 10 },
  maxWhatsappPerCandidatePerDay: { type: Number, min: 0, max: 20, default: 2 },
  jobCooldownMinutes: { type: Number, min: 0, max: 1440, default: 30 },
  dailyPriorityLimit: { type: Number, min: 1, max: 100, default: 10 },
  quietHoursStart: { type: Number, min: 0, max: 23, default: 22 },
  quietHoursEnd: { type: Number, min: 0, max: 23, default: 9 },
  requireVerifiedEmail: { type: Boolean, default: true },
  requireVerifiedPhone: { type: Boolean, default: true },
  verifiedEmployerBoost: { type: Number, min: 0, max: 25, default: 5 },
  premiumEmployerBoost: { type: Number, min: 0, max: 25, default: 3 },
  learningBoostMax: { type: Number, min: 0, max: 25, default: 10 },
  learningIgnoreAfterDays: { type: Number, min: 1, max: 90, default: 7 },
  candidateBatchSize: { type: Number, min: 10, max: 5000, default: 500 },
  weights: {
    role: { type: Number, default: 25 }, skills: { type: Number, default: 20 },
    experience: { type: Number, default: 15 }, location: { type: Number, default: 15 },
    salary: { type: Number, default: 10 }, employmentType: { type: Number, default: 10 },
    industry: { type: Number, default: 5 }, department: { type: Number, default: 5 },
    education: { type: Number, default: 3 }, languages: { type: Number, default: 2 },
    availability: { type: Number, default: 5 },
  },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

export default mongoose.model("JobAlertConfig", schema);
