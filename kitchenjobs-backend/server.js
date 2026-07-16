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

dns.setDefaultResultOrder("ipv4first");

const PORT = process.env.PORT || 5000;

await connectDB();
const valkeyClient = await connectValkey();
startInterviewReminderScheduler();
if (valkeyClient) {
  startJobViewFlusher();
  await startJobAlertWorkers();
} else {
  console.warn("Valkey-backed job views and job-alert queues disabled: Valkey is unavailable or read-only.");
}
startCandidatePlanOperations();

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
    stopCandidatePlanOperations();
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
    stopCandidatePlanOperations();
    await closeValkey();
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
