import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  AI_PROCESSING_POLICY_VERSION,
  assertCandidateAiConsent,
  buildCandidateAiConsentUpdates,
  claimCandidateAiUsage,
  getCandidateAiConsentState,
  releaseStaleCandidateAiReservations,
} from "../utils/candidateAiUsage.js";
import { getActiveCandidatePlan } from "../utils/candidatePlans.js";
import Candidate from "../models/Candidate.js";
import { validateCandidateAiRuntimeConfiguration } from "../config/validateRuntimeConfiguration.js";
import {
  getVerifiedRequestIp,
  verifiedProxyIp,
} from "../middlewares/verifiedProxyIp.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = (relativePath) =>
  fs.readFileSync(path.join(root, relativePath), "utf8");

test("candidate AI plans have bounded monthly usage", () => {
  const free = getActiveCandidatePlan({ name: "free" }).entitlements;
  const pro = getActiveCandidatePlan({ name: "pro" }).entitlements;
  const premium = getActiveCandidatePlan({ name: "premium" }).entitlements;
  assert.equal(free.aiRequestsPerMonth, 0);
  assert.equal(free.aiResumeBuilder, false);
  assert.equal(pro.aiRequestsPerMonth, 20);
  assert.equal(pro.aiResumeBuilder, true);
  assert.equal(pro.coverLetterGenerator, false);
  assert.equal(premium.aiRequestsPerMonth, 100);
  assert.equal(premium.aiResumeBuilder, true);
  assert.equal(premium.coverLetterGenerator, true);
  assert.equal(premium.interviewPrepAi, true);
  assert.equal(premium.careerGuidanceAi, true);
});

test("candidate provider endpoints share a per-user distributed rate limit", () => {
  const routes = source("routes/candidateRoutes.js");
  assert.match(routes, /keyPrefix: "candidate-ai"/);
  assert.match(routes, /requireDistributed: true/);
  assert.equal(
    (routes.match(/router\.post\([^\r\n]+candidateAiRateLimit/g) || []).length,
    4
  );
});

test("production startup refuses to advertise unconfigured candidate AI", () => {
  const names = [
    "GEMINI_API_KEY",
    "GEMINI_PAID_SERVICE_CONFIRMED",
  ];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const secret = "s".repeat(40);
  process.env.GEMINI_PAID_SERVICE_CONFIRMED = "true";
  delete process.env.GEMINI_API_KEY;
  try {
    assert.throws(
      () => validateCandidateAiRuntimeConfiguration(),
      /GEMINI_API_KEY must be configured/
    );
    process.env.GEMINI_API_KEY = secret;
    assert.doesNotThrow(() => validateCandidateAiRuntimeConfiguration());
    process.env.GEMINI_PAID_SERVICE_CONFIRMED = "false";
    assert.throws(
      () => validateCandidateAiRuntimeConfiguration(),
      /GEMINI_PAID_SERVICE_CONFIRMED must be true/
    );
  } finally {
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
});

test("candidate AI requires an explicit current processing consent", () => {
  assert.throws(
    () =>
      assertCandidateAiConsent({
        settings: {
          aiProcessingConsent: true,
          aiProcessingPolicyVersion: "outdated",
        },
      }),
    (error) => error.code === "CANDIDATE_AI_CONSENT_REQUIRED"
  );
  assert.doesNotThrow(() =>
    assertCandidateAiConsent({
      settings: {
        aiProcessingConsent: true,
        aiProcessingPolicyVersion: AI_PROCESSING_POLICY_VERSION,
      },
    })
  );

  assert.equal(
    getCandidateAiConsentState({
      settings: {
        aiProcessingConsent: true,
        aiProcessingPolicyVersion: "outdated",
      },
    }).consentCurrent,
    false
  );
  assert.throws(
    () =>
      buildCandidateAiConsentUpdates({
        consent: true,
        policyVersion: "outdated",
      }),
    (error) => error.code === "CANDIDATE_AI_POLICY_VERSION_MISMATCH"
  );
  const acceptedAt = new Date("2026-07-17T00:00:00.000Z");
  const accepted = buildCandidateAiConsentUpdates({
    consent: true,
    policyVersion: AI_PROCESSING_POLICY_VERSION,
    now: acceptedAt,
  });
  assert.equal(accepted["settings.aiProcessingPolicyVersion"], AI_PROCESSING_POLICY_VERSION);
  assert.equal(accepted["settings.aiProcessingConsentedAt"], acceptedAt);
  const withdrawn = buildCandidateAiConsentUpdates({ consent: false });
  assert.equal(withdrawn["settings.aiProcessingPolicyVersion"], null);
});

test("candidate AI usage is claimed with one atomic bounded update", async () => {
  const originalUpdateOne = Candidate.updateOne;
  const originalFindOneAndUpdate = Candidate.findOneAndUpdate;
  const calls = [];
  Candidate.updateOne = async (filter, update) => {
    calls.push({ kind: "update", filter, update });
    return { modifiedCount: 1 };
  };
  Candidate.findOneAndUpdate = (filter, update) => ({
    select: async () => {
      calls.push({ kind: "claim", filter, update });
      return { aiUsage: { total: 1 } };
    },
  });

  try {
    const usage = await claimCandidateAiUsage(
      {
        _id: "candidate-1",
        plan: { name: "premium", startedAt: new Date() },
        settings: {
          aiProcessingConsent: true,
          aiProcessingPolicyVersion: AI_PROCESSING_POLICY_VERSION,
        },
      },
      "resumeDraft"
    );
    const claim = calls.find((entry) => entry.kind === "claim");
    assert.equal(claim.filter["aiUsage.total"].$lt, 100);
    assert.equal(claim.update.$inc["aiUsage.total"], 1);
    assert.equal(claim.update.$inc["aiUsage.resumeDraft"], 1);
    assert.equal(claim.update.$push["aiUsage.reservations"].tool, "resumeDraft");
    assert.equal(claim.filter["settings.aiProcessingConsent"], true);
    assert.equal(usage.remaining, 99);
    await usage.release();
    await usage.release();
    assert.ok(
      calls.some(
        (entry) =>
          entry.kind === "update" &&
          entry.update?.$inc?.["aiUsage.total"] === -1
      )
    );
    assert.equal(
      calls.filter(
        (entry) =>
          entry.kind === "update" &&
          entry.update?.$inc?.["aiUsage.total"] === -1 &&
          entry.update?.$pull?.["aiUsage.reservations"]
      ).length,
      1
    );
  } finally {
    Candidate.updateOne = originalUpdateOne;
    Candidate.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("candidate AI successful reservations commit exactly once", async () => {
  const originalUpdateOne = Candidate.updateOne;
  const originalFindOneAndUpdate = Candidate.findOneAndUpdate;
  const calls = [];
  Candidate.updateOne = async (filter, update) => {
    calls.push({ filter, update });
    return { modifiedCount: 1 };
  };
  Candidate.findOneAndUpdate = () => ({
    select: async () => ({ aiUsage: { total: 1 } }),
  });
  try {
    const usage = await claimCandidateAiUsage(
      {
        _id: "candidate-commit",
        plan: { name: "pro", startedAt: new Date() },
        settings: {
          aiProcessingConsent: true,
          aiProcessingPolicyVersion: AI_PROCESSING_POLICY_VERSION,
        },
      },
      "resumeDraft"
    );
    await usage.commit();
    await usage.commit();
    assert.equal(
      calls.filter(
        ({ update }) =>
          update?.$pull?.["aiUsage.reservations"] && !update?.$inc
      ).length,
      1
    );
  } finally {
    Candidate.updateOne = originalUpdateOne;
    Candidate.findOneAndUpdate = originalFindOneAndUpdate;
  }
});

test("stale candidate AI reservations are recovered idempotently", async () => {
  const originalFind = Candidate.find;
  const originalUpdateOne = Candidate.updateOne;
  const now = new Date("2026-07-17T10:00:00.000Z");
  const updates = [];
  Candidate.find = () => ({
    select: () => ({
      limit: () => ({
        lean: async () => [
          {
            _id: "candidate-stale",
            aiUsage: {
              periodStart: new Date("2026-07-01T00:00:00.000Z"),
              total: 1,
              resumeDraft: 1,
              reservations: [
                {
                  id: "expired-reservation",
                  tool: "resumeDraft",
                  expiresAt: new Date("2026-07-17T09:55:00.000Z"),
                },
              ],
            },
          },
        ],
      }),
    }),
  });
  Candidate.updateOne = async (filter, update) => {
    updates.push({ filter, update });
    return { modifiedCount: updates.length === 1 ? 1 : 0 };
  };
  try {
    assert.equal(await releaseStaleCandidateAiReservations({ now }), 1);
    assert.equal(updates[0].update.$inc["aiUsage.total"], -1);
    assert.equal(
      updates[0].update.$pull["aiUsage.reservations"].id,
      "expired-reservation"
    );
  } finally {
    Candidate.find = originalFind;
    Candidate.updateOne = originalUpdateOne;
  }
});

test("proxy client IP is accepted only with a fresh valid signature", () => {
  const previous = process.env.PROXY_SHARED_SECRET;
  process.env.PROXY_SHARED_SECRET = "p".repeat(64);
  const timestamp = String(Date.now());
  const clientIp = "203.0.113.42";
  const signature = crypto
    .createHmac("sha256", process.env.PROXY_SHARED_SECRET)
    .update(`${timestamp}\n${clientIp}`)
    .digest("hex");
  const headers = {
    "x-kj-client-ip": clientIp,
    "x-kj-client-ip-timestamp": timestamp,
    "x-kj-client-ip-signature": signature,
  };
  const request = {
    get: (name) => headers[name.toLowerCase()],
    socket: { remoteAddress: "127.0.0.1" },
  };
  verifiedProxyIp(request, {}, () => {});
  assert.equal(getVerifiedRequestIp(request), clientIp);

  const forged = {
    get: (name) =>
      name.toLowerCase() === "x-kj-client-ip"
        ? "198.51.100.9"
        : name.toLowerCase() === "x-kj-client-ip-timestamp"
          ? timestamp
          : "forged",
    socket: { remoteAddress: "127.0.0.2" },
    ip: "198.51.100.200",
  };
  verifiedProxyIp(forged, {}, () => {});
  assert.equal(getVerifiedRequestIp(forged), "127.0.0.2");
  if (previous === undefined) delete process.env.PROXY_SHARED_SECRET;
  else process.env.PROXY_SHARED_SECRET = previous;
});

test("account deletion is scheduled, recoverable, finalized and retained-data aware", () => {
  const deletion = source("utils/accountDeletion.js");
  const operations = source("utils/privacyOperations.js");
  const server = source("server.js");
  const recruiterRoutes = source("routes/recruiterRoutes.js");
  assert.match(deletion, /scheduleAccountDeletion/);
  assert.match(deletion, /cancelScheduledAccountDeletion/);
  assert.match(deletion, /finalizeAccountDeletion/);
  assert.match(deletion, /anonymizeApplications/);
  assert.match(deletion, /deleteFromR2/);
  assert.match(deletion, /CandidateAssignment\.deleteMany/);
  assert.match(deletion, /CandidateSavedSearch\.deleteMany/);
  assert.match(deletion, /RecruiterSavedSearch\.deleteMany/);
  assert.match(deletion, /HiringMessage\.deleteMany/);
  assert.match(deletion, /RecruiterOfferRecipient\.deleteMany/);
  assert.match(deletion, /status:\s*"cancelled"/);
  assert.match(deletion, /requesterState\.deliveryAvailable/);
  assert.match(deletion, /Transfer ownership.*company/i);
  assert.match(operations, /APPLICATION_PII_RETENTION_DAYS/);
  assert.match(operations, /claimExpiredAccountDeletion/);
  assert.match(operations, /SupportTicket\.updateMany/);
  assert.match(server, /startPrivacyOperations\(\)/);
  assert.match(server, /stopPrivacyOperations\(\)/);
  assert.match(recruiterRoutes, /router\.delete\("\/account"/);
});

test("refresh rotation is claimed atomically and logout clears the refresh session", () => {
  const refresh = source("utils/refreshSessions.js");
  const auth = source("controllers/auth.controller.js");
  assert.match(refresh, /rotateRefreshSession/);
  assert.match(refresh, /findOneAndUpdate/);
  assert.match(refresh, /rotationId/);
  assert.match(refresh, /rotatedFrom/);
  assert.match(auth, /REFRESH_IN_PROGRESS/);
  assert.match(auth, /clearRefreshCookie\(res\)/);
  assert.match(auth, /export const logoutAll/);
});

test("candidate AI contact fields are merged locally instead of sent in profile context", () => {
  const controller = source("controllers/candidateController.js");
  const contextStart = controller.indexOf(
    "const profileContext = redactCandidateAiData"
  );
  const promptStart = controller.indexOf("const prompt =", contextStart);
  const context = controller.slice(contextStart, promptStart);
  assert.doesNotMatch(context, /candidate\.user\?\.(?:name|email|phone)/);
  assert.match(context, /providerResumeDraft/);
  assert.match(context, /redactCandidateAiData/);
  assert.match(controller, /\$\{JSON\.stringify\(providerResumeDraft\)\}/);
  assert.doesNotMatch(controller, /\$\{JSON\.stringify\(existingDraft\)\}/);
  assert.match(controller, /name: existingDraft\.name \|\| candidate\.user\?\.name/);
  assert.match(controller, /claimCandidateAiUsage\(candidate, "resumeDraft"\)/);
});

test("candidate settings no longer exposes or submits removed AI consent controls", () => {
  const settingsPage = source("../kitchenjobs-frontend/src/app/candidate/settings/page.jsx");
  assert.doesNotMatch(settingsPage, /section === "ai"/);
  assert.doesNotMatch(settingsPage, /aiProcessingPolicyVersion/);
  const payloadStart = settingsPage.indexOf("const editableSettings");
  const requestStart = settingsPage.indexOf("const response =", payloadStart);
  const payload = settingsPage.slice(payloadStart, requestStart);
  assert.doesNotMatch(payload, /aiProcessingConsent/);
});

test("AI resume generation is paid-only and recruiter provenance comes from the application snapshot", () => {
  const candidateController = source("controllers/candidateController.js");
  const applicationController = source("controllers/applicationController.js");
  const recruiterController = source("controllers/recruiterController.js");
  assert.match(candidateController, /assertCandidateFeature\([\s\S]*?"aiResumeBuilder"/);
  assert.match(candidateController, /"resume\.studio\.aiAssisted": true/);
  assert.match(applicationController, /resumeSnapshot:[\s\S]*?aiAssisted: Boolean/);
  assert.match(recruiterController, /aiAssisted: Boolean\(application\.resumeSnapshot\?\.aiAssisted\)/);
});
