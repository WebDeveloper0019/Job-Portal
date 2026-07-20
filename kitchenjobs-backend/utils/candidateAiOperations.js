import cron from "node-cron";
import { releaseStaleCandidateAiReservations } from "./candidateAiUsage.js";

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
  if (task || process.env.CANDIDATE_AI_OPERATIONS_ENABLED === "false") return;
  task = cron.schedule(
    process.env.CANDIDATE_AI_OPERATIONS_CRON || "* * * * *",
    () =>
      runCandidateAiOperations().catch((error) =>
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
};
