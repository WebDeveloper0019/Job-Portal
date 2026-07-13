import mongoose from "mongoose";

const masterDataSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["country", "state", "city", "institute", "company", "job_role", "skill"],
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    normalizedName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 180,
      index: true,
    },
    country: { type: String, trim: true, maxlength: 100, index: true },
    countryCode: { type: String, trim: true, uppercase: true, maxlength: 3, index: true },
    state: { type: String, trim: true, maxlength: 100, index: true },
    city: { type: String, trim: true, maxlength: 100, index: true },
    phoneCode: { type: String, trim: true, maxlength: 12 },
    source: {
      type: String,
      enum: ["system", "imported", "recruiter", "user_submitted", "admin"],
      default: "system",
      index: true,
    },
    verified: { type: Boolean, default: false, index: true },
    active: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 100, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

masterDataSchema.index(
  { type: 1, normalizedName: 1, country: 1, state: 1, city: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);
masterDataSchema.index({ type: 1, active: 1, priority: 1, name: 1 });
masterDataSchema.index({ type: 1, country: 1, active: 1, priority: 1, name: 1 });

masterDataSchema.pre("validate", function normalize(next) {
  if (this.name) {
    this.name = String(this.name).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    this.normalizedName = this.name.toLowerCase();
  }
  if (this.country) this.country = String(this.country).replace(/\s+/g, " ").trim();
  if (this.state) this.state = String(this.state).replace(/\s+/g, " ").trim();
  if (this.city) this.city = String(this.city).replace(/\s+/g, " ").trim();
  next();
});

const MasterData = mongoose.model("MasterData", masterDataSchema);

export default MasterData;
