import "./config/loadEnv.js";
import dns from "dns";
import { createServer } from "http";

import app from "./app.js";
import connectDB from "./config/connectDB.js";
import { closeValkey, connectValkey } from "./config/valkey.js";
import {
  startJobViewFlusher,
  stopJobViewFlusher,
} from "./utils/jobViewCounter.js";
import {
  startInterviewReminderScheduler,
  stopInterviewReminderScheduler,
} from "./utils/interviewReminders.js";
import { startJobAlertWorkers, stopJobAlertWorkers } from "./services/jobAlerts/queues.js";
import { startCandidatePlanOperations, stopCandidatePlanOperations } from "./utils/candidatePlanOperations.js";
import { startInvoiceDeliveryScheduler, stopInvoiceDeliveryScheduler } from "./utils/invoiceDelivery.js";
import { startPrivacyOperations, stopPrivacyOperations } from "./utils/privacyOperations.js";
import { startCandidateAiOperations, stopCandidateAiOperations } from "./utils/candidateAiOperations.js";
import { validateRuntimeConfiguration } from "./config/validateRuntimeConfiguration.js";
import { startAdminAuditOutbox, stopAdminAuditOutbox } from "./utils/adminAudit.js";
import { startOfferReservationCleanup, stopOfferReservationCleanup } from "./utils/offerReservations.js";
import { validateMongoTransactionCapability } from "./config/mongoTransactionCapability.js";
import { startPaymentReconciliation, stopPaymentReconciliation } from "./utils/paymentReconciliation.js";
import { startJobExpiryOperations, stopJobExpiryOperations } from "./utils/jobExpiryOperations.js";
import { startOpportunityTranslationWorker, stopOpportunityTranslationWorker } from "./services/opportunityTranslations/queues.js";
import { startCompanyTranslationWorker, stopCompanyTranslationWorker } from "./services/companyTranslations/queues.js";
import { startBlogTranslationWorker, stopBlogTranslationWorker } from "./services/blogTranslations/queues.js";
import { startRecruiterOfferCampaigns, stopRecruiterOfferCampaigns } from "./utils/recruiterOfferCampaigns.js";
import { startRecruiterResponseReminders, stopRecruiterResponseReminders } from "./utils/recruiterResponseReminders.js";

dns.setDefaultResultOrder("ipv4first");

const PORT = process.env.PORT || 5000;
const API_BIND_HOST =
  process.env.API_BIND_HOST ||
  (process.env.NODE_ENV === "production" ? "127.0.0.1" : "0.0.0.0");
const positiveInteger = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};
const SHUTDOWN_TIMEOUT_MS = positiveInteger(
  process.env.SHUTDOWN_TIMEOUT_MS,
  25_000
);

validateRuntimeConfiguration();

await connectDB();
await validateMongoTransactionCapability();
const valkeyClient = await connectValkey();
const backgroundWorkersEnabled = process.env.RUN_BACKGROUND_WORKERS !== "false";
if (backgroundWorkersEnabled) {
  startInterviewReminderScheduler();
  if (valkeyClient) {
    startJobViewFlusher();
    await startJobAlertWorkers();
    await startOpportunityTranslationWorker();
    await startCompanyTranslationWorker();
    await startBlogTranslationWorker();
  } else {
    console.warn("Valkey-backed job views and job-alert queues disabled: Valkey is unavailable or read-only.");
  }
  startCandidatePlanOperations();
  startInvoiceDeliveryScheduler();
  startPrivacyOperations();
  startCandidateAiOperations();
  startAdminAuditOutbox();
  startOfferReservationCleanup();
  startPaymentReconciliation();
  startJobExpiryOperations();
  startRecruiterOfferCampaigns();
  startRecruiterResponseReminders();
} else {
  console.log("Background workers disabled for this web process.");
}

const httpServer = createServer(app);
httpServer.requestTimeout = positiveInteger(
  process.env.HTTP_REQUEST_TIMEOUT_MS,
  30_000
);
httpServer.headersTimeout = positiveInteger(
  process.env.HTTP_HEADERS_TIMEOUT_MS,
  15_000
);
httpServer.keepAliveTimeout = positiveInteger(
  process.env.HTTP_KEEP_ALIVE_TIMEOUT_MS,
  5_000
);
httpServer.maxRequestsPerSocket = positiveInteger(
  process.env.HTTP_MAX_REQUESTS_PER_SOCKET,
  1_000
);

httpServer.listen(PORT, API_BIND_HOST, () => {
  console.log(`Server running on http://${API_BIND_HOST}:${PORT}`);
});

const stopSafely = async (label, stop) => {
  try {
    await stop();
  } catch (error) {
    console.error(`${label} shutdown failed:`, error?.message || error);
  }
};

const stopRuntime = async () => {
  await Promise.all([
    stopSafely("Job view flusher", () => stopJobViewFlusher()),
    stopSafely("Interview reminders", () => stopInterviewReminderScheduler()),
    stopSafely("Job alert workers", () => stopJobAlertWorkers()),
    stopSafely("Opportunity translations", () => stopOpportunityTranslationWorker()),
    stopSafely("Company translations", () => stopCompanyTranslationWorker()),
    stopSafely("Blog translations", () => stopBlogTranslationWorker()),
    stopSafely("Candidate plan operations", () => stopCandidatePlanOperations()),
    stopSafely("Invoice delivery", () => stopInvoiceDeliveryScheduler()),
    stopSafely("Privacy operations", () => stopPrivacyOperations()),
    stopSafely("Candidate AI operations", () => stopCandidateAiOperations()),
    stopSafely("Admin audit outbox", () => stopAdminAuditOutbox()),
    stopSafely("Offer reservation cleanup", () => stopOfferReservationCleanup()),
    stopSafely("Payment reconciliation", () => stopPaymentReconciliation()),
    stopSafely("Job expiry operations", () => stopJobExpiryOperations()),
    stopSafely("Recruiter offer campaigns", () => stopRecruiterOfferCampaigns()),
    stopSafely("Recruiter response reminders", () => stopRecruiterResponseReminders()),
    stopSafely("Valkey", () => closeValkey()),
  ]);
};

let shutdownStarted = false;
const shutdown = (signal, exitCode = 0) => {
  if (shutdownStarted) return;
  shutdownStarted = true;
  console.log(`${signal} received. Shutting down gracefully.`);

  const forcedExit = setTimeout(() => {
    console.error(`Graceful shutdown exceeded ${SHUTDOWN_TIMEOUT_MS}ms; forcing exit.`);
    process.exit(exitCode || 1);
  }, SHUTDOWN_TIMEOUT_MS);
  forcedExit.unref();

  httpServer.close(async () => {
    await stopRuntime();
    clearTimeout(forcedExit);
    process.exit(exitCode);
  });
  httpServer.closeIdleConnections?.();
};

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
  shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  process.exit(1);
});

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
