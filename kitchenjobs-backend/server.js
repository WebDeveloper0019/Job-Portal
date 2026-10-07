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

dns.setDefaultResultOrder("ipv4first");

const PORT = process.env.PORT || 5000;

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
} else {
  console.log("Background workers disabled for this web process.");
}

const httpServer = createServer(app);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
  httpServer.close(async () => {
    await stopJobViewFlusher().catch(() => {});
    stopInterviewReminderScheduler();
    await stopJobAlertWorkers();
    await stopOpportunityTranslationWorker();
    await stopCompanyTranslationWorker();
    await stopBlogTranslationWorker();
    stopCandidatePlanOperations();
    stopInvoiceDeliveryScheduler();
    stopPrivacyOperations();
    stopCandidateAiOperations();
    stopAdminAuditOutbox();
    stopOfferReservationCleanup();
    stopPaymentReconciliation();
    stopJobExpiryOperations();
    stopRecruiterOfferCampaigns();
    await closeValkey();
    process.exit(1);
  });
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  process.exit(1);
});

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down gracefully.`);
  httpServer.close(async () => {
    await stopJobViewFlusher().catch((error) => {
      console.error("Final job view flush failed:", error.message);
    });
    stopInterviewReminderScheduler();
    await stopJobAlertWorkers();
    await stopOpportunityTranslationWorker();
    await stopCompanyTranslationWorker();
    await stopBlogTranslationWorker();
    stopCandidatePlanOperations();
    stopInvoiceDeliveryScheduler();
    stopPrivacyOperations();
    stopCandidateAiOperations();
    stopAdminAuditOutbox();
    stopOfferReservationCleanup();
    stopPaymentReconciliation();
    stopJobExpiryOperations();
    stopRecruiterOfferCampaigns();
    await closeValkey();
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
