import cron from "node-cron";
import InvoiceDelivery from "../models/InvoiceDelivery.js";
import CandidateTransaction from "../models/CandidateTransaction.js";
import RecruiterTransaction from "../models/RecruiterTransaction.js";
import { sendInvoiceEmail } from "./invoiceEmail.js";
import { markWorkerStopped, registerWorker, runTrackedWorker } from "./workerHealth.js";

let task;

const transactionModel = (accountType) =>
  accountType === "candidate" ? CandidateTransaction : RecruiterTransaction;

const deliverOne = async (id) => {
  const delivery = await InvoiceDelivery.findOneAndUpdate(
    {
      _id: id,
      status: { $in: ["pending", "failed"] },
      nextAttemptAt: { $lte: new Date() },
    },
    { $set: { status: "processing", lockedAt: new Date() }, $inc: { attempts: 1 } },
    { returnDocument: "after" }
  );
  if (!delivery) return false;
  try {
    await sendInvoiceEmail({
      to: delivery.recipient,
      invoice: delivery.invoice,
      accountType: delivery.accountType,
    });
    const sentAt = new Date();
    delivery.status = "sent";
    delivery.sentAt = sentAt;
    delivery.lastError = undefined;
    await delivery.save();
    await transactionModel(delivery.accountType).updateOne(
      { _id: delivery.transactionId },
      { $set: { "invoice.sentAt": sentAt } }
    );
    return true;
  } catch (error) {
    const delayMinutes = Math.min(24 * 60, 2 ** Math.min(delivery.attempts, 10));
    delivery.status = delivery.attempts >= 8 ? "failed" : "pending";
    delivery.nextAttemptAt = new Date(Date.now() + delayMinutes * 60_000);
    delivery.lastError = String(error?.message || "Invoice delivery failed.").slice(0, 1000);
    await delivery.save();
    return false;
  }
};

export const getInvoiceEnqueueAction = (status) => {
  if (status === "sent") return "preserve";
  if (status === "processing") return "update_only";
  return "schedule";
};

export const queueInvoiceDelivery = async ({ accountType, transactionId, recipient, invoice }) => {
  if (!recipient) return null;
  let delivery = await InvoiceDelivery.findOneAndUpdate(
    { accountType, transactionId },
    {
      $setOnInsert: {
        accountType,
        transactionId,
        recipient,
        invoice,
        status: "pending",
        nextAttemptAt: new Date(),
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  const action = getInvoiceEnqueueAction(delivery.status);
  if (action === "preserve") return delivery;
  if (action === "update_only") {
    return InvoiceDelivery.findOneAndUpdate(
      { _id: delivery._id, status: "processing" },
      { $set: { recipient, invoice } },
      { returnDocument: "after" }
    );
  }

  delivery = await InvoiceDelivery.findOneAndUpdate(
    { _id: delivery._id, status: { $in: ["pending", "failed"] } },
    {
      $set: {
        recipient,
        invoice,
        status: "pending",
        nextAttemptAt: new Date(),
        lastError: undefined,
      },
    },
    { returnDocument: "after" }
  );
  if (!delivery) return InvoiceDelivery.findOne({ accountType, transactionId });
  setImmediate(() => deliverOne(delivery._id).catch((error) =>
    console.error("Invoice delivery failed:", error.message)
  ));
  return delivery;
};

export const runInvoiceDeliveryQueue = async () => {
  const stale = new Date(Date.now() - 10 * 60_000);
  await InvoiceDelivery.updateMany(
    { status: "processing", lockedAt: { $lt: stale } },
    { $set: { status: "pending", nextAttemptAt: new Date() } }
  );
  const due = await InvoiceDelivery.find({
    status: { $in: ["pending", "failed"] },
    nextAttemptAt: { $lte: new Date() },
    attempts: { $lt: 8 },
  }).select("_id").sort({ nextAttemptAt: 1 }).limit(20).lean();
  await Promise.allSettled(due.map((item) => deliverOne(item._id)));
};

export const startInvoiceDeliveryScheduler = () => {
  if (task) return;
  const schedule = process.env.INVOICE_DELIVERY_CRON || "* * * * *";
  registerWorker("invoice-delivery", { schedule, critical: true, staleAfterMs: 5 * 60_000 });
  task = cron.schedule(schedule, () =>
    runTrackedWorker("invoice-delivery", () => runInvoiceDeliveryQueue()).catch((error) =>
      console.error("Invoice delivery queue failed:", error.message)
    )
  );
};

export const stopInvoiceDeliveryScheduler = () => {
  task?.stop();
  task = undefined;
  markWorkerStopped("invoice-delivery");
};
