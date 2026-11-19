import crypto from "crypto";
import cron from "node-cron";
import AdminAuditLog from "../models/AdminAuditLog.js";
import AdminAuditOutbox from "../models/AdminAuditOutbox.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

let task;

const retryAt = (attempts) =>
  new Date(Date.now() + Math.min(60, 2 ** Math.min(attempts, 6)) * 60_000);

export const buildDueAdminAuditFilter = (
  now = new Date(),
  staleAfterMs = 10 * 60_000
) => ({
  $or: [
    {
      status: { $in: ["pending", "failed"] },
      nextAttemptAt: { $lte: now },
    },
    {
      status: "processing",
      lockedAt: { $lt: new Date(now.getTime() - staleAfterMs) },
    },
  ],
});

const deliverAuditEvent = async (outboxId) => {
  const staleAt = new Date(Date.now() - 10 * 60_000);
  const item = await AdminAuditOutbox.findOneAndUpdate(
    {
      _id: outboxId,
      $or: [
        { status: { $in: ["pending", "failed"] }, nextAttemptAt: { $lte: new Date() } },
        { status: "processing", lockedAt: { $lt: staleAt } },
      ],
    },
    {
      $set: { status: "processing", lockedAt: new Date() },
      $inc: { attempts: 1 },
    },
    { returnDocument: "after" }
  );
  if (!item) return false;

  try {
    await AdminAuditLog.updateOne(
      { eventId: item.eventId },
      { $setOnInsert: { ...item.event, eventId: item.eventId } },
      { upsert: true }
    );
    await AdminAuditOutbox.deleteOne({ _id: item._id });
    return true;
  } catch (error) {
    await AdminAuditOutbox.updateOne(
      { _id: item._id },
      {
        $set: {
          status: "failed",
          nextAttemptAt: retryAt(item.attempts),
          lastError: String(error?.message || "Audit delivery failed.").slice(0, 1000),
        },
      }
    );
    return false;
  }
};

/**
 * Writes the audit record immediately when possible. If the primary write
 * fails, the exact event is durably placed in an outbox before the protected
 * action may return success. Failure of both writes is intentionally fail
 * closed.
 */
export const recordAdminAuditEvent = async (event) => {
  const eventId = crypto.randomUUID();
  const durableEvent = { ...event, eventId };
  const auditDocument = new AdminAuditLog(durableEvent);
  // Schema problems are programming errors, not transient delivery failures.
  // Validate before using the outbox so an invalid event can never be treated
  // as durably recorded.
  await auditDocument.validate();
  try {
    return await auditDocument.save();
  } catch (primaryError) {
    try {
      const queued = await AdminAuditOutbox.create({
        eventId,
        event: durableEvent,
        status: "pending",
        nextAttemptAt: new Date(),
        lastError: String(primaryError?.message || "Primary audit write failed.").slice(0, 1000),
      });
      setImmediate(() => {
        deliverAuditEvent(queued._id).catch((error) =>
          console.error("Admin audit outbox delivery failed:", error.message)
        );
      });
      return queued;
    } catch (outboxError) {
      outboxError.cause = primaryError;
      throw outboxError;
    }
  }
};

export const runAdminAuditOutbox = async () => {
  const due = await AdminAuditOutbox.find(buildDueAdminAuditFilter())
    .select("_id")
    .sort({ nextAttemptAt: 1 })
    .limit(50)
    .lean();
  await Promise.allSettled(due.map((item) => deliverAuditEvent(item._id)));
};

export const startAdminAuditOutbox = () => {
  if (task) return;
  const schedule = process.env.ADMIN_AUDIT_OUTBOX_CRON || "* * * * *";
  registerWorker("admin-audit-outbox", { schedule, critical: true, staleAfterMs: 5 * 60_000 });
  task = cron.schedule(
    schedule,
    () =>
      runTrackedWorker("admin-audit-outbox", () => runAdminAuditOutbox()).catch((error) =>
        console.error("Admin audit outbox sweep failed:", error.message)
      )
  );
};

export const stopAdminAuditOutbox = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("admin-audit-outbox");
};
