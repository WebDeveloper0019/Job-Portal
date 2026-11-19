import crypto from "node:crypto";
import OperationalIncident from "../models/OperationalIncident.js";

const redact = (value = "") => String(value)
  .replace(/(?:mongodb(?:\+srv)?|redis|rediss):\/\/[^\s]+/gi, "[connection-redacted]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
  .replace(/\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/g, "[phone]")
  .replace(/\b(?:bearer|token|secret|password|otp|key)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
  .slice(0, 500);

const stableStackFrame = (stack = "") => String(stack)
  .split("\n")
  .map((line) => line.trim())
  .find((line) => line.includes("kitchenjobs-backend") && !line.includes("node_modules"))
  ?.replace(/:\d+:\d+/g, ":#:#") || "unknown";

export const buildIncidentFingerprint = ({ error, method, path, statusCode, code }) =>
  crypto.createHash("sha256").update([
    error?.name || "Error",
    method || "",
    path || "",
    statusCode || 500,
    code || "",
    stableStackFrame(error?.stack),
  ].join("|")).digest("hex");

export const recordOperationalIncident = async ({ error, req, statusCode, code }) => {
  const method = String(req?.method || "").slice(0, 10);
  const path = String(req?.originalUrl || req?.path || "unknown").split("?")[0].slice(0, 300);
  const fingerprint = buildIncidentFingerprint({ error, method, path, statusCode, code });
  const now = new Date();
  const severity = Number(statusCode) >= 503 ? "critical" : "error";
  await OperationalIncident.findOneAndUpdate(
    { fingerprint },
    {
      $set: {
        severity,
        source: "http",
        errorClass: String(error?.name || "Error").slice(0, 100),
        code: String(code || error?.code || "").slice(0, 100),
        message: redact(error?.message || "Unhandled server error."),
        method,
        path,
        statusCode: Number(statusCode) || 500,
        lastSeenAt: now,
        lastRequestId: String(req?.requestId || "").slice(0, 80),
        release: String(process.env.APP_VERSION || process.env.GIT_COMMIT || "unknown").slice(0, 120),
        status: "open",
      },
      $setOnInsert: { firstSeenAt: now },
      $inc: { count: 1 },
      $unset: { acknowledgedAt: "", acknowledgedBy: "", resolvedAt: "", resolvedBy: "" },
    },
    { upsert: true, returnDocument: "after" }
  );
};
