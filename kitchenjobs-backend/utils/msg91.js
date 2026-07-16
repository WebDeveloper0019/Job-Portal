import axios from "axios";
import DeliveryLog from "../models/DeliveryLog.js";

const MSG91_BASE_URL = "https://control.msg91.com/api/v5/otp";
const MSG91_WHATSAPP_URL = "https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";
const DEFAULT_COUNTRY_CODE = "91";

const OTP_TEMPLATE_ENV_BY_PURPOSE = {
  registration: "MSG91_REGISTRATION_OTP_TEMPLATE_ID",
  login: "MSG91_LOGIN_OTP_TEMPLATE_ID",
  reset_password: "MSG91_RESET_PASSWORD_OTP_TEMPLATE_ID",
  phone_verification: "MSG91_REGISTRATION_OTP_TEMPLATE_ID",
};

export const getOtpTemplateId = (purpose = "registration") => {
  const purposeTemplateEnv = OTP_TEMPLATE_ENV_BY_PURPOSE[purpose];
  const purposeTemplateId = purposeTemplateEnv
    ? process.env[purposeTemplateEnv]
    : "";

  return purposeTemplateId || process.env.MSG91_OTP_TEMPLATE_ID || "";
};

export const isMsg91OtpConfigured = (purpose = "registration") =>
  Boolean(
    process.env.MSG91_AUTH_KEY &&
      getOtpTemplateId(purpose) &&
      !process.env.MSG91_AUTH_KEY.startsWith("your_")
  );

export const sendOtp = async (phone, otp, purpose = "registration") => {
  const templateId = getOtpTemplateId(purpose);
  const mobile = `${process.env.MSG91_COUNTRY_CODE || DEFAULT_COUNTRY_CODE}${phone}`;

  try {
    const response = await axios.get(MSG91_BASE_URL, {
      params: {
        template_id: templateId,
        mobile,
        authkey: process.env.MSG91_AUTH_KEY,
        otp,
        otp_expiry: process.env.MSG91_OTP_EXPIRY || 5,
      },
      timeout: 8000,
    });

    await DeliveryLog.create({
      channel: "sms",
      provider: "msg91",
      recipient: mobile,
      template: templateId,
      messageType: `${purpose}_otp`,
      providerMessageId:
        response.data?.request_id || response.data?.message_id || response.data?.id || "",
      status: "sent",
      eventAt: new Date(),
      metadata: { purpose },
    }).catch(() => null);

    return response.data;
  } catch (error) {
    await DeliveryLog.create({
      channel: "sms",
      provider: "msg91",
      recipient: mobile,
      template: templateId,
      messageType: `${purpose}_otp`,
      status: "failed",
      errorMessage: error.message || "MSG91 OTP delivery failed.",
      eventAt: new Date(),
      metadata: { purpose },
    }).catch(() => null);
    throw error;
  }
};

export const isMsg91WhatsappConfigured = () => Boolean(
  process.env.MSG91_AUTH_KEY?.trim() &&
  process.env.MSG91_WHATSAPP_TEMPLATE_NAME?.trim() &&
  process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER?.trim()
);

export const sendWhatsappJobAlert = async ({ phone, candidateName, jobTitle, companyName, trackingUrl }) => {
  if (!isMsg91WhatsappConfigured()) throw new Error("MSG91 WhatsApp delivery is not configured.");
  const mobile = `${process.env.MSG91_COUNTRY_CODE || DEFAULT_COUNTRY_CODE}${String(phone || "").replace(/\D/g, "").slice(-10)}`;
  const response = await axios.post(MSG91_WHATSAPP_URL, {
    integrated_number: process.env.MSG91_WHATSAPP_INTEGRATED_NUMBER,
    content_type: "template",
    payload: {
      messaging_product: "whatsapp", type: "template",
      template: {
        name: process.env.MSG91_WHATSAPP_TEMPLATE_NAME,
        language: { code: process.env.MSG91_WHATSAPP_TEMPLATE_LANGUAGE || "en", policy: "deterministic" },
        to_and_components: [{ to: [mobile], components: { body_1: { type: "text", value: candidateName }, body_2: { type: "text", value: jobTitle }, body_3: { type: "text", value: companyName }, body_4: { type: "text", value: trackingUrl } } }],
      },
    },
  }, { headers: { authkey: process.env.MSG91_AUTH_KEY, "Content-Type": "application/json" }, timeout: 10000 });
  const providerMessageId = response.data?.request_id || response.data?.message_id || response.data?.id || "";
  await DeliveryLog.create({ channel: "whatsapp", provider: "msg91", recipient: mobile, template: process.env.MSG91_WHATSAPP_TEMPLATE_NAME, messageType: "job_alert_reminder", providerMessageId, status: "sent", eventAt: new Date(), metadata: { jobTitle } }).catch(() => null);
  return { providerMessageId, data: response.data };
};
