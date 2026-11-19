import mongoose from "mongoose";

const operationalIncidentSchema = new mongoose.Schema({
  fingerprint: { type: String, required: true, unique: true, index: true, maxlength: 64 },
  status: { type: String, enum: ["open", "acknowledged", "resolved"], default: "open", index: true },
  severity: { type: String, enum: ["warning", "error", "critical"], default: "error", index: true },
  source: { type: String, default: "http", maxlength: 40 },
  errorClass: { type: String, maxlength: 100 },
  code: { type: String, maxlength: 100 },
  message: { type: String, maxlength: 500 },
  method: { type: String, maxlength: 10 },
  path: { type: String, maxlength: 300, index: true },
  statusCode: { type: Number },
  count: { type: Number, default: 1, min: 1 },
  firstSeenAt: { type: Date, default: Date.now, index: true },
  lastSeenAt: { type: Date, default: Date.now, index: true },
  lastRequestId: { type: String, maxlength: 80 },
  release: { type: String, maxlength: 120 },
  acknowledgedAt: Date,
  acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  resolvedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

operationalIncidentSchema.index({ status: 1, lastSeenAt: -1 });
operationalIncidentSchema.index({ severity: 1, lastSeenAt: -1 });

export default mongoose.model("OperationalIncident", operationalIncidentSchema);
