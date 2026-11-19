const workerStates = new Map();

const iso = (value) => value ? new Date(value).toISOString() : null;

const redactErrorMessage = (value = "") => String(value)
  .replace(/(?:mongodb(?:\+srv)?|redis|rediss):\/\/[^\s]+/gi, "[connection-redacted]")
  .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
  .replace(/\b(?:bearer|token|secret|password|otp|key|authkey)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
  .slice(0, 300);

const safeError = (error) => ({
  name: String(error?.name || "Error").slice(0, 80),
  message: redactErrorMessage(error?.message || "Worker execution failed."),
});

export const registerWorker = (name, {
  schedule = "",
  enabled = true,
  critical = false,
  staleAfterMs = 0,
} = {}) => {
  const current = workerStates.get(name) || {};
  const now = new Date();
  workerStates.set(name, {
    ...current,
    name,
    schedule,
    enabled: Boolean(enabled),
    critical: Boolean(critical),
    staleAfterMs: Math.max(0, Number(staleAfterMs) || 0),
    state: enabled ? "waiting" : "disabled",
    startedAt: enabled ? current.startedAt || now : null,
    stoppedAt: null,
  });
};

export const markWorkerStopped = (name) => {
  const current = workerStates.get(name);
  if (!current) return;
  workerStates.set(name, {
    ...current,
    state: current.enabled ? "stopped" : "disabled",
    stoppedAt: new Date(),
  });
};

export const markWorkerSuccess = (name, result) => {
  const current = workerStates.get(name) || { name, enabled: true };
  workerStates.set(name, {
    ...current,
    state: "healthy",
    lastFinishedAt: new Date(),
    lastSuccessAt: new Date(),
    lastError: null,
    successCount: Number(current.successCount || 0) + 1,
    lastResult: result && typeof result === "object"
      ? Object.fromEntries(Object.entries(result).filter(([, value]) => ["string", "number", "boolean"].includes(typeof value)).slice(0, 12))
      : undefined,
  });
};

export const markWorkerFailure = (name, error) => {
  const current = workerStates.get(name) || { name, enabled: true };
  workerStates.set(name, {
    ...current,
    state: "failed",
    lastFinishedAt: new Date(),
    lastFailureAt: new Date(),
    lastError: safeError(error),
    failureCount: Number(current.failureCount || 0) + 1,
  });
};

export const runTrackedWorker = async (name, operation) => {
  const current = workerStates.get(name) || { name, enabled: true };
  workerStates.set(name, {
    ...current,
    state: "running",
    lastStartedAt: new Date(),
    runCount: Number(current.runCount || 0) + 1,
  });
  try {
    const result = await operation();
    markWorkerSuccess(name, result);
    return result;
  } catch (error) {
    markWorkerFailure(name, error);
    throw error;
  }
};

export const resetWorkerHealthForTests = () => workerStates.clear();

export const getWorkerHealthSnapshot = ({ now = new Date() } = {}) =>
  [...workerStates.values()]
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((worker) => {
      const lastActivity = worker.lastSuccessAt || worker.lastStartedAt || worker.startedAt;
      const stale = Boolean(
        worker.enabled &&
        worker.staleAfterMs > 0 &&
        lastActivity &&
        now.getTime() - new Date(lastActivity).getTime() > worker.staleAfterMs
      );
      const state = stale && !["failed", "stopped"].includes(worker.state)
        ? "stale"
        : worker.state;
      return {
        name: worker.name,
        schedule: worker.schedule || null,
        enabled: worker.enabled !== false,
        critical: Boolean(worker.critical),
        state,
        healthy: worker.enabled === false || ["waiting", "running", "healthy"].includes(state),
        startedAt: iso(worker.startedAt),
        stoppedAt: iso(worker.stoppedAt),
        lastStartedAt: iso(worker.lastStartedAt),
        lastFinishedAt: iso(worker.lastFinishedAt),
        lastSuccessAt: iso(worker.lastSuccessAt),
        lastFailureAt: iso(worker.lastFailureAt),
        runCount: Number(worker.runCount || 0),
        successCount: Number(worker.successCount || 0),
        failureCount: Number(worker.failureCount || 0),
        lastError: worker.lastError || null,
        lastResult: worker.lastResult || null,
      };
    });
