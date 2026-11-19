import cron from "node-cron";
import { releaseStaleCandidateAiReservations } from "./candidateAiUsage.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

let task;

export const runCandidateAiOperations = async () => {
  const released = await releaseStaleCandidateAiReservations();
  if (released > 0) {
    console.warn(
      JSON.stringify({
        level: "warn",
        event: "candidate_ai_stale_reservations_released",
        count: released,
      })
    );
  }
  return released;
};

export const startCandidateAiOperations = () => {
  const enabled = process.env.CANDIDATE_AI_OPERATIONS_ENABLED !== "false";
  const schedule = process.env.CANDIDATE_AI_OPERATIONS_CRON || "* * * * *";
  registerWorker("candidate-ai-operations", { enabled, schedule, staleAfterMs: 5 * 60_000 });
  if (task || !enabled) return;
  task = cron.schedule(
    schedule,
    () =>
      runTrackedWorker("candidate-ai-operations", () => runCandidateAiOperations()).catch((error) =>
        console.error(
          JSON.stringify({
            level: "error",
            event: "candidate_ai_operations_failed",
            errorClass: error?.name || "Error",
          })
        )
      )
  );
};

export const stopCandidateAiOperations = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("candidate-ai-operations");
};
