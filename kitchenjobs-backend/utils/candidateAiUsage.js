import Candidate from "../models/Candidate.js";
import ApiError from "./ApiError.js";
import crypto from "node:crypto";
import {
  getActiveCandidatePlan,
  getCandidateApplicationPeriodStart,
} from "./candidatePlans.js";

export const AI_PROCESSING_POLICY_VERSION =
  process.env.AI_PROCESSING_POLICY_VERSION || "2026-07-17";

const TOOL_FIELDS = Object.freeze({
  resumeDraft: "resumeDraft",
  coverLetter: "coverLetter",
  interviewPrep: "interviewPrep",
  careerGuidance: "careerGuidance",
});

const reservationTtlMs = () => {
  const configured = Number(process.env.CANDIDATE_AI_RESERVATION_TTL_MS || 5 * 60 * 1000);
  return Number.isFinite(configured)
    ? Math.min(Math.max(configured, 2 * 60 * 1000), 30 * 60 * 1000)
    : 5 * 60 * 1000;
};

const configuredLimit = (plan) =>
  Number(plan?.entitlements?.aiRequestsPerMonth || 0);

export const assertCandidateAiConsent = (candidate) => {
  const settings = candidate?.settings || {};
  if (
    settings.aiProcessingConsent !== true ||
    settings.aiProcessingPolicyVersion !== AI_PROCESSING_POLICY_VERSION
  ) {
    throw new ApiError(
      403,
      "Accept the current AI data-processing notice before using AI tools.",
      {
        code: "CANDIDATE_AI_CONSENT_REQUIRED",
        details: { policyVersion: AI_PROCESSING_POLICY_VERSION },
      }
    );
  }
};

export const getCandidateAiConsentState = (candidate) => ({
  policyVersion: AI_PROCESSING_POLICY_VERSION,
  consentCurrent: Boolean(
    candidate?.settings?.aiProcessingConsent === true &&
      candidate?.settings?.aiProcessingPolicyVersion ===
        AI_PROCESSING_POLICY_VERSION
  ),
  consentedAt: candidate?.settings?.aiProcessingConsentedAt || null,
});

export const buildCandidateAiConsentUpdates = ({
  consent,
  policyVersion,
  now = new Date(),
}) => {
  if (typeof consent !== "boolean") {
    throw new ApiError(
      400,
      "AI processing consent must be accepted or declined explicitly."
    );
  }
  if (consent && policyVersion !== AI_PROCESSING_POLICY_VERSION) {
    throw new ApiError(409, "Review the current AI processing notice before accepting.", {
      code: "CANDIDATE_AI_POLICY_VERSION_MISMATCH",
      details: { policyVersion: AI_PROCESSING_POLICY_VERSION },
    });
  }
  return {
    "settings.aiProcessingConsent": consent,
    "settings.aiProcessingConsentedAt": consent ? now : null,
    "settings.aiProcessingPolicyVersion": consent
      ? AI_PROCESSING_POLICY_VERSION
      : null,
  };
};

export const claimCandidateAiUsage = async (candidate, tool) => {
  const field = TOOL_FIELDS[tool];
  if (!field) throw new Error(`Unknown candidate AI usage tool: ${tool}`);

  assertCandidateAiConsent(candidate);
  const activePlan = getActiveCandidatePlan(candidate?.plan);
  const limit = configuredLimit(activePlan);
  if (!limit) {
    throw new ApiError(403, "Your current candidate plan does not include AI requests.", {
      code: "CANDIDATE_AI_QUOTA_UNAVAILABLE",
      details: { plan: activePlan.key, limit: 0 },
    });
  }

  const periodStart = getCandidateApplicationPeriodStart(candidate.plan);
  const reservationId = crypto.randomUUID();
  const reservationCreatedAt = new Date();
  const reservationExpiresAt = new Date(
    reservationCreatedAt.getTime() + reservationTtlMs()
  );
  await Candidate.updateOne(
    {
      _id: candidate._id,
      $or: [
        { "aiUsage.periodStart": { $exists: false } },
        { "aiUsage.periodStart": null },
        { "aiUsage.periodStart": { $ne: periodStart } },
      ],
    },
    {
      $set: {
        aiUsage: {
          periodStart,
          total: 0,
          resumeDraft: 0,
          coverLetter: 0,
          interviewPrep: 0,
          careerGuidance: 0,
          reservations: [],
        },
      },
    }
  );

  const updated = await Candidate.findOneAndUpdate(
    {
      _id: candidate._id,
      "aiUsage.periodStart": periodStart,
      "aiUsage.total": { $lt: limit },
      "aiUsage.reservations.id": { $ne: reservationId },
      "settings.aiProcessingConsent": true,
      "settings.aiProcessingPolicyVersion": AI_PROCESSING_POLICY_VERSION,
    },
    {
      $inc: {
        "aiUsage.total": 1,
        [`aiUsage.${field}`]: 1,
      },
      $push: {
        "aiUsage.reservations": {
          id: reservationId,
          tool,
          createdAt: reservationCreatedAt,
          expiresAt: reservationExpiresAt,
        },
      },
    },
    { returnDocument: "after" }
  ).select("aiUsage");

  if (!updated) {
    const current = await Candidate.findById(candidate._id).select("settings");
    assertCandidateAiConsent(current);
    throw new ApiError(
      429,
      `You have used all ${limit} AI requests included in this billing period.`,
      {
        code: "CANDIDATE_AI_MONTHLY_LIMIT_REACHED",
        details: { plan: activePlan.key, limit, periodStart },
      }
    );
  }

  let terminalState = "reserved";
  const reservationFilter = {
    _id: candidate._id,
    "aiUsage.periodStart": periodStart,
    "aiUsage.reservations.id": reservationId,
  };
  return {
    reservationId,
    limit,
    used: Number(updated.aiUsage?.total || 0),
    remaining: Math.max(0, limit - Number(updated.aiUsage?.total || 0)),
    periodStart,
    async commit() {
      if (terminalState !== "reserved") return terminalState === "committed";
      const result = await Candidate.updateOne(reservationFilter, {
        $pull: { "aiUsage.reservations": { id: reservationId } },
      });
      if (Number(result?.modifiedCount || 0) > 0) {
        terminalState = "committed";
        return true;
      }

      // A period rollover can remove an old reservation and its counter together.
      const current = await Candidate.findById(candidate._id).select(
        "aiUsage.periodStart aiUsage.reservations"
      );
      const samePeriod =
        current?.aiUsage?.periodStart?.getTime?.() === periodStart.getTime();
      const stillReserved = current?.aiUsage?.reservations?.some(
        (reservation) => reservation.id === reservationId
      );
      if (!samePeriod || !stillReserved) {
        terminalState = "committed";
        return true;
      }
      throw new Error("Candidate AI usage reservation could not be committed.");
    },
    async release() {
      if (terminalState !== "reserved") return terminalState === "released";
      const result = await Candidate.updateOne(
        {
          ...reservationFilter,
          "aiUsage.total": { $gt: 0 },
          [`aiUsage.${field}`]: { $gt: 0 },
        },
        {
          $inc: {
            "aiUsage.total": -1,
            [`aiUsage.${field}`]: -1,
          },
          $pull: { "aiUsage.reservations": { id: reservationId } },
        }
      );
      if (Number(result?.modifiedCount || 0) > 0) {
        terminalState = "released";
        return true;
      }

      const current = await Candidate.findById(candidate._id).select(
        "aiUsage.periodStart aiUsage.reservations"
      );
      const samePeriod =
        current?.aiUsage?.periodStart?.getTime?.() === periodStart.getTime();
      const stillReserved = current?.aiUsage?.reservations?.some(
        (reservation) => reservation.id === reservationId
      );
      if (!samePeriod || !stillReserved) {
        terminalState = "released";
        return true;
      }
      throw new Error("Candidate AI usage reservation could not be released.");
    },
  };
};

export const releaseStaleCandidateAiReservations = async ({
  now = new Date(),
  batchSize = 100,
} = {}) => {
  const candidates = await Candidate.find({
    "aiUsage.reservations.expiresAt": { $lte: now },
  })
    .select("aiUsage")
    .limit(Math.min(Math.max(Number(batchSize) || 100, 1), 500))
    .lean();

  let released = 0;
  for (const candidate of candidates) {
    const periodStart = candidate.aiUsage?.periodStart;
    const reservations = (candidate.aiUsage?.reservations || []).filter(
      (reservation) => new Date(reservation.expiresAt).getTime() <= now.getTime()
    );
    for (const reservation of reservations) {
      const field = TOOL_FIELDS[reservation.tool];
      if (!field || !periodStart) continue;
      const result = await Candidate.updateOne(
        {
          _id: candidate._id,
          "aiUsage.periodStart": periodStart,
          "aiUsage.total": { $gt: 0 },
          [`aiUsage.${field}`]: { $gt: 0 },
          "aiUsage.reservations": {
            $elemMatch: { id: reservation.id, expiresAt: { $lte: now } },
          },
        },
        {
          $inc: {
            "aiUsage.total": -1,
            [`aiUsage.${field}`]: -1,
          },
          $pull: { "aiUsage.reservations": { id: reservation.id } },
        }
      );
      released += Number(result?.modifiedCount || 0);
    }
  }
  return released;
};
