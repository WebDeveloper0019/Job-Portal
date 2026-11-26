import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { isValkeyReady } from "../config/valkey.js";
import { isMongoTransactionReady } from "../config/mongoTransactionCapability.js";
import { checkClamAvHealth } from "../utils/clamAvScanner.js";
import { getWorkerHealthSnapshot } from "../utils/workerHealth.js";
import { isMsg91OtpConfigured } from "../utils/msg91.js";
import { getCcavenueApiUrl, getCcavenueConfig } from "../utils/ccavenue.js";
import { isCloudflareSupportAiConfigured } from "../utils/supportAiProvider.js";
import OperationalIncident from "../models/OperationalIncident.js";

const configured = (...names) => names.every((name) => {
  const value = String(process.env[name] || "").trim();
  return value && !/replace|xxxx|example/i.test(value);
});

const integration = (name, ready, status, required = true) => ({
  name,
  required,
  ready: Boolean(ready),
  status,
});

const EXPECTED_WORKERS = [
  "admin-audit-outbox",
  "candidate-ai-operations",
  "candidate-plan-operations",
  "company-translation",
  "company-translation-reconciliation",
  "blog-translation",
  "blog-translation-reconciliation",
  "interview-reminders",
  "invoice-delivery",
  "job-alert-email",
  "job-alert-match",
  "job-alert-reminder",
  "job-expiry",
  "job-view-flusher",
  "offer-reservation-cleanup",
  "opportunity-translation",
  "opportunity-translation-reconciliation",
  "payment-reconciliation",
  "privacy-operations",
  "promotion-offer-campaigns",
];

export const getOperationalHealth = asyncHandler(async (_req, res) => {
  const [clamAv, openIncidents, criticalIncidents] = await Promise.all([
    checkClamAvHealth(),
    OperationalIncident.countDocuments({ status: { $ne: "resolved" } }),
    OperationalIncident.countDocuments({
      status: { $ne: "resolved" },
      severity: "critical",
    }),
  ]);
  const workersEnabled = process.env.RUN_BACKGROUND_WORKERS !== "false";
  const observedWorkers = getWorkerHealthSnapshot();
  const observedNames = new Set(observedWorkers.map((worker) => worker.name));
  const missingWorkers = workersEnabled
    ? EXPECTED_WORKERS.filter((name) => !observedNames.has(name))
    : [];
  const workers = [
    ...observedWorkers,
    ...missingWorkers.map((name) => ({
      name,
      enabled: true,
      critical: true,
      state: "not_started",
      healthy: false,
      schedule: null,
      lastError: null,
    })),
  ].sort((left, right) => left.name.localeCompare(right.name));

  // Use the same configuration rules as the live integrations. Keeping a
  // second list of environment-variable names here caused false alarms when
  // OTP templates were split by purpose and CCAvenue added safe defaults.
  const msg91OtpReady = ["registration", "login", "reset_password"]
    .every((purpose) => isMsg91OtpConfigured(purpose));
  let ccavenueReady = false;
  let ccavenueStatus = "not_configured";
  try {
    const ccavenueConfig = getCcavenueConfig();
    getCcavenueApiUrl(ccavenueConfig);
    ccavenueReady = true;
    ccavenueStatus = `configured_${ccavenueConfig.mode}`;
  } catch {
    // Operational health reports readiness without exposing credential or
    // validation details to the admin response.
  }
  const supportAiProvider = String(process.env.SUPPORT_AI_PROVIDER || "local").toLowerCase();
  const supportAiReady = supportAiProvider !== "cloudflare" || isCloudflareSupportAiConfigured();

  const integrations = [
    integration("MongoDB", mongoose.connection.readyState === 1, mongoose.connection.readyState === 1 ? "ready" : "unavailable"),
    integration("MongoDB transactions", isMongoTransactionReady(), isMongoTransactionReady() ? "ready" : "unavailable"),
    integration("Valkey", isValkeyReady(), isValkeyReady() ? "ready" : "unavailable"),
    integration("ClamAV", clamAv.ready, clamAv.status),
    integration("R2 public storage", configured("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PUBLIC_BUCKET", "R2_PUBLIC_URL"), configured("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PUBLIC_BUCKET", "R2_PUBLIC_URL") ? "configured" : "not_configured"),
    integration("R2 private storage", configured("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PRIVATE_BUCKET"), configured("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_PRIVATE_BUCKET") ? "configured" : "not_configured"),
    integration("Resend email", configured("RESEND_API_KEY", "EMAIL_FROM"), configured("RESEND_API_KEY", "EMAIL_FROM") ? "configured" : "not_configured"),
    integration(
      "Support assistant AI",
      supportAiReady,
      supportAiProvider === "cloudflare" ? (supportAiReady ? "configured_cloudflare" : "not_configured") : "local_fallback",
      supportAiProvider === "cloudflare"
    ),
    integration("MSG91 OTP", msg91OtpReady, msg91OtpReady ? "configured" : "not_configured"),
    integration("CCAvenue", ccavenueReady, ccavenueStatus),
    integration("GST verification", configured("GSTVERIFY_API_KEY", "GSTVERIFY_API_URL"), configured("GSTVERIFY_API_KEY", "GSTVERIFY_API_URL") ? "configured" : "not_configured", false),
  ];

  const integrationsHealthy = integrations.every((item) => !item.required || item.ready);
  const workersHealthy = !workersEnabled || workers.every((worker) => worker.healthy);

  res.status(200).json({
    success: true,
    data: {
      overall: integrationsHealthy && workersHealthy && criticalIncidents === 0
        ? "healthy"
        : "attention_required",
      checkedAt: new Date().toISOString(),
      runtime: {
        node: process.version,
        environment: process.env.NODE_ENV || "development",
        release: process.env.APP_VERSION || process.env.GIT_COMMIT || "unknown",
        uptimeSeconds: Math.floor(process.uptime()),
        backgroundWorkersEnabled: workersEnabled,
      },
      integrations,
      workers,
      incidents: {
        open: openIncidents,
        critical: criticalIncidents,
        healthy: criticalIncidents === 0,
      },
    },
  });
});
