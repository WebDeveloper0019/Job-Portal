import mongoose from "mongoose";
import Recruiter from "../models/Recruiter.js";
import RecruiterCreditUsage from "../models/RecruiterCreditUsage.js";
import ApiError from "./ApiError.js";
import { getActiveRecruiterCreditFilter } from "./recruiterPlans.js";

const normalizeKey = (value) => String(value || "").trim().slice(0, 160);

export const consumeRecruiterCredit = async ({
  recruiterId,
  field,
  usageType,
  idempotencyKey,
  resourceType = "",
  resourceId = "",
  metadata = {},
  emptyMessage,
}) => {
  const safeKey = normalizeKey(idempotencyKey);
  if (!safeKey) {
    throw new ApiError(400, "An Idempotency-Key header is required for this paid action.", {
      code: "IDEMPOTENCY_KEY_REQUIRED",
    });
  }

  const existing = await RecruiterCreditUsage.findOne({
    recruiter: recruiterId,
    usageType,
    idempotencyKey: safeKey,
  }).lean();
  if (existing) {
    return { usage: existing, creditsRemaining: existing.creditsRemaining, reused: true };
  }

  const session = await mongoose.startSession();
  let usage;
  let updatedRecruiter;
  try {
    await session.withTransaction(async () => {
      const duplicate = await RecruiterCreditUsage.findOne({
        recruiter: recruiterId,
        usageType,
        idempotencyKey: safeKey,
      })
        .session(session)
        .lean();
      if (duplicate) {
        usage = duplicate;
        return;
      }

      updatedRecruiter = await Recruiter.findOneAndUpdate(
        {
          _id: recruiterId,
          ...getActiveRecruiterCreditFilter(field),
        },
        { $inc: { [`plan.${field}`]: -1 } },
        { returnDocument: "after", session }
      );
      if (!updatedRecruiter) throw new ApiError(402, emptyMessage);

      [usage] = await RecruiterCreditUsage.create(
        [
          {
            recruiter: recruiterId,
            creditField: field,
            usageType,
            idempotencyKey: safeKey,
            resourceType,
            resourceId: String(resourceId || "").slice(0, 120),
            amount: 1,
            creditsRemaining: Number(updatedRecruiter.plan?.[field] || 0),
            metadata,
          },
        ],
        { session }
      );
    });
  } catch (error) {
    if (error?.code === 11000) {
      const racedUsage = await RecruiterCreditUsage.findOne({
        recruiter: recruiterId,
        usageType,
        idempotencyKey: safeKey,
      }).lean();
      if (racedUsage) {
        return {
          usage: racedUsage,
          creditsRemaining: racedUsage.creditsRemaining,
          reused: true,
        };
      }
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return {
    usage,
    creditsRemaining: Number(updatedRecruiter?.plan?.[field] || usage?.creditsRemaining || 0),
    reused: !updatedRecruiter,
  };
};
