import crypto from "crypto";

const secret = () => {
  const value = process.env.JOB_ALERT_TRACKING_SECRET || process.env.JWT_ACCESS_SECRET;
  if (!value) throw new Error("JOB_ALERT_TRACKING_SECRET or JWT_ACCESS_SECRET must be configured.");
  return value;
};
export const createTrackingToken = (alertId) => {
  const payload = Buffer.from(String(alertId)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
};
export const verifyTrackingToken = (token) => {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return Buffer.from(payload, "base64url").toString("utf8");
};
