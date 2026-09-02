import axios from "axios";
import DeliveryLog from "../models/DeliveryLog.js";
import { normalizeLocale } from "../config/localeRegistry.js";

const MSG91_OTP_URL = "https://control.msg91.com/api/v5/otp";
const MSG91_WHATSAPP_URL = "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";
const DEFAULT_COUNTRY_CODE = "91";

const OTP_TEMPLATE_ENV_BY_PURPOSE = {
  registration: "MSG91_REGISTRATION_OTP_TEMPLATE_ID",
  login: "MSG91_LOGIN_OTP_TEMPLATE_ID",
  reset_password: "MSG91_RESET_PASSWORD_OTP_TEMPLATE_ID",
  phone_verification: "MSG91_REGISTRATION_OTP_TEMPLATE_ID",
};

export const WHATSAPP_TEMPLATE_ENV_BY_EVENT = Object.freeze({
  job_alert: "MSG91_WHATSAPP_JOB_ALERT_TEMPLATE",
  interview_scheduled: "MSG91_WHATSAPP_INTERVIEW_SCHEDULED_TEMPLATE",
  interview_reminder: "MSG91_WHATSAPP_INTERVIEW_REMINDER_TEMPLATE",
  application_status: "MSG91_WHATSAPP_APPLICATION_STATUS_TEMPLATE",
  application_submitted: "MSG91_WHATSAPP_APPLICATION_SUBMITTED_TEMPLATE",
  candidate_invite: "MSG91_WHATSAPP_CANDIDATE_INVITE_TEMPLATE",
});

export const getOtpTemplateId = (purpose = "registration") => {
  const purposeTemplateEnv = OTP_TEMPLATE_ENV_BY_PURPOSE[purpose];
  return (purposeTemplateEnv ? process.env[purposeTemplateEnv] : "") || process.env.MSG91_OTP_TEMPLATE_ID || "";
};

export const getWhatsappTemplateName = (event, locale = "en") => {
  const envName = WHATSAPP_TEMPLATE_ENV_BY_EVENT[event];
  const safeLocale = normalizeLocale(locale);
  const localized = safeLocale === "en" ? "" : process.env[`${envName}_${safeLocale.toUpperCase()}`]?.trim();
  if (localized) return localized;
  const configured = envName ? process.env[envName]?.trim() : "";
  if (configured) return configured;
  return event === "job_alert" ? process.env.MSG91_WHATSAPP_TEMPLATE_NAME?.trim() || "" : "";
};

export const normalizeMsg91Mobile = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  const nationalNumber = digits.slice(-10);
  if (!/^\d{10}$/.test(nationalNumber)) return "";
  return `${process.env.MSG91_COUNTRY_CODE || DEFAULT_COUNTRY_CODE}${nationalNumber}`;
};

export const isMsg91OtpConfigured = (purpose = "registration") => Boolean(
  process.env.MSG91_AUTH_KEY && getOtpTemplateId(purpose) && !process.env.MSG91_AUTH_KEY.startsWith("your_")
);

export const isMsg91WhatsappConfigured = (event = "job_alert", locale = "en") => Boolean(
  process.env.MSG91_AUTH_KEY?.trim() && getWhatsappTemplateName(event, locale) && process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER?.trim()
);

export const sendOtp = async (phone, otp, purpose = "registration") => {
  const templateId = getOtpTemplateId(purpose);
  const mobile = normalizeMsg91Mobile(phone);
  try {
    const response = await axios.get(MSG91_OTP_URL, {
      params: { template_id: templateId, mobile, authkey: process.env.MSG91_AUTH_KEY, otp, otp_expiry: process.env.MSG91_OTP_EXPIRY || 5 },
      timeout: 8000,
    });
    await DeliveryLog.create({ channel: "sms", provider: "msg91", recipient: mobile, template: templateId, messageType: `${purpose}_otp`, providerMessageId: response.data?.request_id || response.data?.message_id || response.data?.id || "", status: "sent", eventAt: new Date(), metadata: { purpose } }).catch(() => null);
    return response.data;
  } catch (error) {
    await DeliveryLog.create({ channel: "sms", provider: "msg91", recipient: mobile || String(phone || ""), template: templateId, messageType: `${purpose}_otp`, status: "failed", errorMessage: error.message || "MSG91 OTP delivery failed.", eventAt: new Date(), metadata: { purpose } }).catch(() => null);
    throw error;
  }
};

export const sendWhatsappTemplate = async ({ event, phone, variables = [], recipientUser, messageType = event, metadata = {}, locale = "en" }) => {
  const safeLocale = normalizeLocale(locale);
  const localizedTemplate = safeLocale !== "en" && process.env[`${WHATSAPP_TEMPLATE_ENV_BY_EVENT[event]}_${safeLocale.toUpperCase()}`]?.trim();
  const templateLocale = localizedTemplate ? safeLocale : "en";
  const templateName = getWhatsappTemplateName(event, templateLocale);
  const mobile = normalizeMsg91Mobile(phone);
  if (!isMsg91WhatsappConfigured(event, templateLocale)) throw new Error(`MSG91 WhatsApp ${event} template is not configured.`);
  if (!mobile) throw new Error("A valid 10-digit WhatsApp mobile number is required.");
  if (!Array.isArray(variables) || variables.some((value) => value === undefined || value === null || String(value).trim() === "")) throw new Error(`MSG91 WhatsApp ${event} variables are incomplete.`);
  const components = Object.fromEntries(variables.map((value, index) => [`body_${index + 1}`, { type: "text", value: String(value) }]));

  try {
    const response = await axios.post(MSG91_WHATSAPP_URL, {
      integrated_number: process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER,
      content_type: "template",
      payload: { messaging_product: "whatsapp", type: "template", template: { name: templateName, language: { code: templateLocale === "hi" ? "hi" : process.env.MSG91_WHATSAPP_TEMPLATE_LANGUAGE || "en", policy: "deterministic" }, to_and_components: [{ to: [mobile], components }] } },
    }, { headers: { authkey: process.env.MSG91_AUTH_KEY, "Content-Type": "application/json" }, timeout: 10000 });
    const providerMessageId = response.data?.request_id || response.data?.message_id || response.data?.id || "";
    await DeliveryLog.create({ channel: "whatsapp", provider: "msg91", recipient: mobile, recipientUser, template: templateName, messageType, providerMessageId, status: "sent", eventAt: new Date(), metadata: { ...metadata, locale: templateLocale } }).catch((error) => console.error("Unable to persist WhatsApp delivery log:", error.message));
    return { providerMessageId, data: response.data };
  } catch (error) {
    await DeliveryLog.create({ channel: "whatsapp", provider: "msg91", recipient: mobile, recipientUser, template: templateName, messageType, status: "failed", eventAt: new Date(), errorMessage: error.response?.data?.message || error.message || "MSG91 WhatsApp delivery failed.", metadata: { ...metadata, locale: templateLocale } }).catch((logError) => console.error("Unable to persist failed WhatsApp delivery log:", logError.message));
    throw error;
  }
};

export const sendWhatsappTemplateSafely = async (payload, context = "WhatsApp notification") => {
  try {
    return await sendWhatsappTemplate(payload);
  } catch (error) {
    console.error(`${context} failed:`, error.response?.data || error.message);
    return null;
  }
};

export const sendWhatsappJobAlert = ({ phone, candidateName, jobTitle, location, salary, companyName, trackingUrl, recipientUser }) => sendWhatsappTemplate({
  event: "job_alert", phone, recipientUser, messageType: "job_alert",
  variables: [candidateName, jobTitle, location, salary, companyName, trackingUrl], metadata: { jobTitle },
});
