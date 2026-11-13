import crypto from "crypto";
import Candidate from "../models/Candidate.js";
import DeliveryLog from "../models/DeliveryLog.js";
import JobAlert from "../models/JobAlert.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const safeEqual = (left, right) => {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const webhookAuthorized = (req) => {
  const expected = process.env.MSG91_WEBHOOK_SECRET?.trim();
  if (!expected) return process.env.NODE_ENV !== "production";
  const supplied = req.get("x-msg91-webhook-secret") || req.query.token || req.get("authorization")?.replace(/^Bearer\s+/i, "");
  return safeEqual(supplied, expected);
};

const collectObjects = (value, output = [], depth = 0) => {
  if (!value || depth > 8) return output;
  if (Array.isArray(value)) {
    value.forEach((item) => collectObjects(item, output, depth + 1));
    return output;
  }
  if (typeof value !== "object") return output;
  output.push(value);
  Object.values(value).forEach((item) => collectObjects(item, output, depth + 1));
  return output;
};

const normalizedStatus = (value) => {
  const status = String(value || "").trim().toLowerCase();
  if (["delivered", "delivery"].includes(status)) return "delivered";
  if (["read", "seen"].includes(status)) return "read";
  if (["failed", "failure", "undelivered", "rejected"].includes(status)) return "failed";
  if (["sent", "submitted", "accepted"].includes(status)) return "sent";
  return "";
};

const providerIdOf = (item) => item.message_id || item.messageId || item.request_id || item.requestId || item.uuid || item.id || "";
const phoneOf = (item) => String(item.from || item.customerNumber || item.mobile || item.phone || item.recipient_id || item.recipientId || "").replace(/\D/g, "").slice(-10);
const textOf = (item) => String(
  (typeof item.text === "string" ? item.text : item.text?.body)
  || item.message?.text
  || item.message
  || item.body?.text
  || item.content
  || "",
).trim();
const stopWords = new Set(["STOP", "UNSUBSCRIBE", "CANCEL", "END", "QUIT"]);

const optOutMarketingByPhone = async (phone) => {
  if (!/^\d{10}$/.test(phone)) return false;
  const user = await User.findOne({ phone: { $regex: `${phone}$` }, role: "candidate" }).select("_id").lean();
  if (!user) return false;
  await Candidate.updateOne({ user: user._id }, {
    $set: { "settings.whatsappJobAlertsConsent": false },
    $unset: { "settings.whatsappJobAlertsConsentedAt": 1 },
  });
  return true;
};

export const handleMsg91WhatsappWebhook = asyncHandler(async (req, res) => {
  if (!webhookAuthorized(req)) return res.status(401).json({ success: false, message: "Webhook authentication failed." });
  const objects = collectObjects(req.body);
  let updated = 0;
  let optedOut = false;

  for (const item of objects) {
    const status = normalizedStatus(item.status || item.eventName || item.event || item.type);
    const providerMessageId = providerIdOf(item);
    if (status && providerMessageId) {
      const rawEventAt = item.timestamp || item.ts || item.requestedAt;
      const eventAt = rawEventAt
        ? new Date(/^\d+$/.test(String(rawEventAt))
          ? (Number(rawEventAt) > 1e12 ? Number(rawEventAt) : Number(rawEventAt) * 1000)
          : rawEventAt)
        : new Date();
      const update = { status, eventAt };
      if (status === "failed") update.errorMessage = String(item.error?.message || item.reason || item.description || "WhatsApp delivery failed").slice(0, 1000);
      const delivery = await DeliveryLog.findOneAndUpdate({ provider: "msg91", channel: "whatsapp", providerMessageId }, { $set: update }, { returnDocument: "after" });
      if (delivery) updated += 1;
      const alertUpdate = status === "failed"
        ? { "whatsapp.status": "failed", "whatsapp.error": update.errorMessage }
        : status === "delivered" || status === "read"
          ? { "whatsapp.status": "delivered", "whatsapp.deliveredAt": eventAt }
          : { "whatsapp.status": "sent" };
      await JobAlert.updateOne({ "whatsapp.providerMessageId": providerMessageId }, { $set: alertUpdate });
    }

    const reply = textOf(item).toUpperCase();
    if (stopWords.has(reply)) optedOut = await optOutMarketingByPhone(phoneOf(item)) || optedOut;
  }

  return res.status(200).json({ success: true, updated, optedOut });
});
