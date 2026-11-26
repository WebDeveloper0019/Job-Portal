import {
  getCcavenueApiUrl,
  getCcavenueConfig,
} from "../utils/ccavenue.js";

const MIN_SECRET_LENGTH = 32;
const GEMINI_MODEL_PATTERN = /^[a-z0-9][a-z0-9._-]{1,80}$/;
const CLOUDFLARE_AI_MODEL_PATTERN = /^@cf\/[a-z0-9][a-z0-9._/-]{1,120}$/i;
const CLOUDFLARE_ACCOUNT_ID_PATTERN = /^[a-f0-9]{32}$/i;
const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const assertSecret = (name, value) => {
  if (!value || String(value).length < MIN_SECRET_LENGTH) {
    throw new Error(
      `${name} must be configured with at least ${MIN_SECRET_LENGTH} characters in production.`
    );
  }
};

const assertHttpsOrigin = (name, value) => {
  let parsed;
  try {
    parsed = new URL(String(value || ""));
  } catch {
    throw new Error(`${name} must be a valid HTTPS origin in production.`);
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.username ||
    parsed.password ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(`${name} must be a valid HTTPS origin in production.`);
  }
};

const assertConfigured = (name, value) => {
  const configured = String(value || "").trim();
  if (!configured) {
    throw new Error(`${name} must be configured in production.`);
  }
  return configured;
};

const assertHttpsUrl = (name, value) => {
  let parsed;
  try {
    parsed = new URL(assertConfigured(name, value));
  } catch {
    throw new Error(`${name} must be a valid HTTPS URL in production.`);
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error(`${name} must be a valid HTTPS URL in production.`);
  }
  return parsed;
};

const assertDistinctSecrets = (entries) => {
  const seen = new Map();
  for (const [name, value] of entries) {
    assertSecret(name, value);
    const normalized = String(value);
    const reusedBy = seen.get(normalized);
    if (reusedBy) {
      throw new Error(`${name} must be a dedicated secret and cannot reuse ${reusedBy}.`);
    }
    seen.set(normalized, name);
  }
};

export const validateCandidateAiRuntimeConfiguration = () => {
  assertSecret("GEMINI_API_KEY", process.env.GEMINI_API_KEY);
  if (
    String(process.env.GEMINI_PAID_SERVICE_CONFIRMED || "").toLowerCase() !==
    "true"
  ) {
    throw new Error(
      "GEMINI_PAID_SERVICE_CONFIRMED must be true in production before candidate data is sent to Gemini."
    );
  }
  const geminiModel = String(
    process.env.GEMINI_CANDIDATE_MODEL ||
      process.env.GEMINI_RESUME_MODEL ||
      "gemini-3.5-flash"
  )
    .trim()
    .toLowerCase();
  if (!GEMINI_MODEL_PATTERN.test(geminiModel)) {
    throw new Error("GEMINI_CANDIDATE_MODEL is invalid.");
  }
};

export const validateRuntimeConfiguration = () => {
  if (process.env.NODE_ENV !== "production") return;

  const apiBindHost = String(
    process.env.API_BIND_HOST || "127.0.0.1"
  ).trim().toLowerCase();
  if (!["127.0.0.1", "::1", "localhost"].includes(apiBindHost)) {
    throw new Error(
      "API_BIND_HOST must use a loopback address in production; expose the API through Nginx only."
    );
  }

  assertDistinctSecrets([
    ["JWT_ACCESS_SECRET", process.env.JWT_ACCESS_SECRET],
    ["JWT_ADMIN_ACCESS_SECRET", process.env.JWT_ADMIN_ACCESS_SECRET],
    ["REFRESH_TOKEN_PEPPER", process.env.REFRESH_TOKEN_PEPPER],
    ["PASSWORD_PEPPER", process.env.PASSWORD_PEPPER],
    ["OTP_PEPPER", process.env.OTP_PEPPER],
    ["NEWSLETTER_TOKEN_SECRET", process.env.NEWSLETTER_TOKEN_SECRET],
    ["JOB_ALERT_TRACKING_SECRET", process.env.JOB_ALERT_TRACKING_SECRET],
    ["JOB_CURSOR_SECRET", process.env.JOB_CURSOR_SECRET],
    ["PROXY_SHARED_SECRET", process.env.PROXY_SHARED_SECRET],
    ["MSG91_WEBHOOK_SECRET", process.env.MSG91_WEBHOOK_SECRET],
  ]);
  assertHttpsOrigin("CLIENT_URL", process.env.CLIENT_URL);
  assertHttpsOrigin("SERVER_URL", process.env.SERVER_URL);
  assertHttpsUrl("API_PUBLIC_URL", process.env.API_PUBLIC_URL);
  validateCandidateAiRuntimeConfiguration();

  const supportAiProvider = String(process.env.SUPPORT_AI_PROVIDER || "local").trim().toLowerCase();
  if (!['local', 'cloudflare'].includes(supportAiProvider)) {
    throw new Error("SUPPORT_AI_PROVIDER must be local or cloudflare.");
  }
  if (supportAiProvider === "cloudflare") {
    const accountId = assertConfigured(
      "CLOUDFLARE_AI_ACCOUNT_ID",
      process.env.CLOUDFLARE_AI_ACCOUNT_ID || process.env.R2_ACCOUNT_ID
    );
    if (!CLOUDFLARE_ACCOUNT_ID_PATTERN.test(accountId)) {
      throw new Error("CLOUDFLARE_AI_ACCOUNT_ID is invalid.");
    }
    assertSecret("CLOUDFLARE_AI_API_TOKEN", process.env.CLOUDFLARE_AI_API_TOKEN);
    const model = String(process.env.CLOUDFLARE_SUPPORT_AI_MODEL || "@cf/meta/llama-3.1-8b-instruct").trim();
    if (!CLOUDFLARE_AI_MODEL_PATTERN.test(model)) {
      throw new Error("CLOUDFLARE_SUPPORT_AI_MODEL is invalid.");
    }
  }

  const mongoUri = assertConfigured("MONGO_URI", process.env.MONGO_URI);
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error("MONGO_URI must be a valid MongoDB connection URI in production.");
  }

  assertConfigured("CCAVENUE_MODE", process.env.CCAVENUE_MODE);
  assertConfigured("CCAVENUE_API_URL", process.env.CCAVENUE_API_URL);
  const ccavenue = getCcavenueConfig();
  getCcavenueApiUrl(ccavenue);
  if (
    ccavenue.mode !== "live" &&
    String(process.env.ALLOW_TEST_PAYMENT_GATEWAY || "").toLowerCase() !== "true"
  ) {
    throw new Error(
      "CCAVENUE_MODE must be live in production unless ALLOW_TEST_PAYMENT_GATEWAY=true is explicitly set for staging."
    );
  }

  for (const name of [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_PUBLIC_BUCKET",
    "R2_PRIVATE_BUCKET",
    "RESEND_API_KEY",
    "EMAIL_FROM",
    "MSG91_AUTH_KEY",
    "MSG91_REGISTRATION_OTP_TEMPLATE_ID",
    "MSG91_LOGIN_OTP_TEMPLATE_ID",
    "MSG91_RESET_PASSWORD_OTP_TEMPLATE_ID",
    "MSG91_WHATSAPP_INTEGRATED_NUMBER",
    "MSG91_WHATSAPP_JOB_ALERT_TEMPLATE",
    "MSG91_WHATSAPP_INTERVIEW_SCHEDULED_TEMPLATE",
    "MSG91_WHATSAPP_INTERVIEW_REMINDER_TEMPLATE",
    "MSG91_WHATSAPP_APPLICATION_STATUS_TEMPLATE",
    "MSG91_WHATSAPP_APPLICATION_SUBMITTED_TEMPLATE",
    "MSG91_WHATSAPP_CANDIDATE_INVITE_TEMPLATE",
    "CLAMAV_HOST",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GSTVERIFY_API_KEY",
    "INVOICE_SUPPLIER_NAME",
    "INVOICE_SUPPLIER_ADDRESS",
    "INVOICE_SUPPLIER_STATE",
    "INVOICE_SUPPLIER_GSTIN",
    "INVOICE_SUPPLIER_EMAIL",
    "INVOICE_SAC_CODE",
  ]) {
    assertConfigured(name, process.env[name]);
  }
  assertHttpsUrl("R2_PUBLIC_URL", process.env.R2_PUBLIC_URL);
  assertHttpsUrl("GSTVERIFY_API_URL", process.env.GSTVERIFY_API_URL);
  if (process.env.R2_PUBLIC_BUCKET === process.env.R2_PRIVATE_BUCKET) {
    throw new Error("R2_PUBLIC_BUCKET and R2_PRIVATE_BUCKET must be different in production.");
  }
  if (!String(process.env.EMAIL_FROM).includes("@")) {
    throw new Error("EMAIL_FROM must contain a valid sender address in production.");
  }
  if (!GSTIN_PATTERN.test(String(process.env.INVOICE_SUPPLIER_GSTIN).trim().toUpperCase())) {
    throw new Error("INVOICE_SUPPLIER_GSTIN must be a valid 15-character GSTIN in production.");
  }
  const invoiceGstRate = Number(process.env.INVOICE_GST_RATE);
  if (![0, 5, 12, 18, 28].includes(invoiceGstRate)) {
    throw new Error("INVOICE_GST_RATE must be one of the supported GST slabs: 0, 5, 12, 18 or 28.");
  }
  if (String(process.env.MALWARE_SCAN_REQUIRED || "").toLowerCase() !== "true") {
    throw new Error("MALWARE_SCAN_REQUIRED must be true in production.");
  }

  if (String(process.env.COOKIE_SECURE || "").toLowerCase() !== "true") {
    throw new Error("COOKIE_SECURE must be true in production.");
  }
  const sameSite = String(process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
  if (!["lax", "strict"].includes(sameSite)) {
    throw new Error("COOKIE_SAME_SITE must be lax or strict in production.");
  }
  const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS);
  if (!Number.isInteger(trustProxyHops) || trustProxyHops < 1 || trustProxyHops > 10) {
    throw new Error("TRUST_PROXY_HOPS must be an integer between 1 and 10 in production.");
  }

  if (!process.env.VALKEY_URL?.trim()) {
    throw new Error(
      "VALKEY_URL must be configured in production for distributed rate limiting and queues."
    );
  }
};
