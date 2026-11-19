import assert from "node:assert/strict";
import dns from "node:dns";
import { after, before, describe, test } from "node:test";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import supertest from "supertest";

const enabled = process.env.RUN_DB_INTEGRATION === "true";

describe("database-backed authorization and quota integration", { skip: !enabled }, () => {
  let app;
  let User;
  let Candidate;
  let generateAccessToken;
  let generateAdminAccessToken;
  let claimCandidateAiUsage;
  let aiPolicyVersion;
  let OperationalIncident;
  let recordOperationalIncident;

  before(async () => {
    const uri = String(process.env.INTEGRATION_MONGO_URI || "").trim();
    if (!uri) throw new Error("INTEGRATION_MONGO_URI is required.");

    process.env.NODE_ENV = "test";
    process.env.CLIENT_URL = "http://127.0.0.1:3100";
    process.env.JWT_ACCESS_SECRET = "integration-access-secret-which-is-at-least-32-characters";
    process.env.JWT_ADMIN_ACCESS_SECRET = "integration-admin-secret-which-is-at-least-32-characters";
    process.env.PASSWORD_PEPPER = "integration-password-pepper-at-least-32-characters";
    process.env.OTP_PEPPER = "integration-otp-pepper-at-least-32-characters";
    process.env.VALKEY_URL = "";
    delete process.env.RESEND_API_KEY;

    dns.setDefaultResultOrder("ipv4first");
    dns.setServers(["8.8.8.8", "8.8.4.4"]);

    await mongoose.connect(uri, { autoIndex: true });
    assert.match(
      mongoose.connection.name,
      /^kitchenjobs_codex_test_[a-z0-9_]+$/,
      "Integration tests refuse to run against a non-test database."
    );

    ({ default: app } = await import("../app.js"));
    ({ default: User } = await import("../models/user.model.js"));
    ({ default: Candidate } = await import("../models/Candidate.js"));
    ({ generateAccessToken, generateAdminAccessToken } = await import(
      "../utils/generateToken.js"
    ));
    ({
      claimCandidateAiUsage,
      AI_PROCESSING_POLICY_VERSION: aiPolicyVersion,
    } = await import("../utils/candidateAiUsage.js"));
    ({ default: OperationalIncident } = await import("../models/OperationalIncident.js"));
    ({ recordOperationalIncident } = await import("../utils/operationalIncidents.js"));
  });

  after(async () => {
    if (mongoose.connection.readyState !== 1) return;
    assert.match(mongoose.connection.name, /^kitchenjobs_codex_test_[a-z0-9_]+$/);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  test("real middleware enforces role and token-version boundaries", async () => {
    const candidateUser = await User.create({
      role: "candidate",
      name: "Integration Candidate",
      email: "candidate.integration@example.test",
      phone: "919900000001",
      password: "Strong!Pass123",
      status: "active",
      isPhoneVerified: true,
    });
    await Candidate.create({ user: candidateUser._id });

    const token = generateAccessToken(candidateUser);
    const candidateResponse = await supertest(app)
      .get("/api/v1/candidate/me")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(candidateResponse.status, 200);
    assert.equal(candidateResponse.body.data.candidate.user.role, "candidate");

    const crossRoleResponse = await supertest(app)
      .get("/api/v1/recruiter/profile")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(crossRoleResponse.status, 403);
    assert.equal(crossRoleResponse.body.code, "ACCESS_DENIED");

    await User.updateOne({ _id: candidateUser._id }, { $inc: { tokenVersion: 1 } });
    const revokedResponse = await supertest(app)
      .get("/api/v1/candidate/me")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(revokedResponse.status, 401);
    assert.equal(revokedResponse.body.code, "SESSION_REVOKED");
  });

  test("AI quota claims remain bounded under real concurrent Mongo updates", async () => {
    const user = await User.create({
      role: "candidate",
      name: "AI Integration Candidate",
      email: "ai.integration@example.test",
      phone: "919900000002",
      password: "Strong!Pass123",
      status: "active",
      isPhoneVerified: true,
    });
    const candidate = await Candidate.create({
      user: user._id,
      plan: {
        name: "premium",
        billingCycle: "monthly",
        startedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      settings: {
        aiProcessingConsent: true,
        aiProcessingConsentedAt: new Date(),
        aiProcessingPolicyVersion: aiPolicyVersion,
      },
    });

    const results = await Promise.allSettled(
      Array.from({ length: 120 }, () =>
        claimCandidateAiUsage(candidate, "resumeDraft")
      )
    );
    const granted = results
      .filter((result) => result.status === "fulfilled")
      .map((result) => result.value);
    const denied = results.filter((result) => result.status === "rejected");

    assert.equal(granted.length, 100);
    assert.equal(denied.length, 20);
    assert.ok(
      denied.every(
        (result) => result.reason?.code === "CANDIDATE_AI_MONTHLY_LIMIT_REACHED"
      )
    );

    const storedAtLimit = await Candidate.findById(candidate._id).lean();
    assert.equal(storedAtLimit.aiUsage.total, 100);
    assert.equal(storedAtLimit.aiUsage.resumeDraft, 100);

    await Promise.all(granted.map((usage) => usage.release()));
    const storedAfterRelease = await Candidate.findById(candidate._id).lean();
    assert.equal(storedAfterRelease.aiUsage.total, 0);
    assert.equal(storedAfterRelease.aiUsage.resumeDraft, 0);
  });

  test("account deletion requires CSRF and schedules real privacy state", async () => {
    const user = await User.findOne({ email: "candidate.integration@example.test" })
      .select("+tokenVersion");
    const token = generateAccessToken(user);

    const missingCsrf = await supertest(app)
      .delete("/api/v1/candidate/account")
      .set("Authorization", `Bearer ${token}`)
      .send({ reason: "Integration test" });
    assert.equal(missingCsrf.status, 403);
    assert.equal(missingCsrf.body.code, "SECURITY_TOKEN_INVALID");

    const agent = supertest.agent(app);
    const csrfResponse = await agent.get("/api/v1/auth/csrf");
    assert.equal(csrfResponse.status, 200);
    const csrfToken = csrfResponse.body.data.csrfToken;

    const scheduled = await agent
      .delete("/api/v1/candidate/account")
      .set("Authorization", `Bearer ${token}`)
      .set("X-CSRF-Token", csrfToken)
      .send({ reason: "Integration test" });
    assert.equal(scheduled.status, 202);

    const [storedUser, storedCandidate] = await Promise.all([
      User.findById(user._id).lean(),
      Candidate.findOne({ user: user._id }).lean(),
    ]);
    assert.ok(storedUser.deletionRequestedAt);
    assert.ok(storedUser.deletionScheduledAt > new Date());
    assert.equal(storedCandidate.settings.profileVisibility, "private");
    assert.equal(storedCandidate.openToWork, false);
  });

  test("admin module middleware rejects an unassigned secondary admin", async () => {
    await User.create({
      role: "admin",
      name: "Owner Admin",
      email: "owner.admin.integration@example.test",
      phone: "919900000003",
      password: "Strong!Pass123",
      status: "active",
      adminTwoFactorEnabled: true,
    });
    const secondary = await User.create({
      role: "admin",
      name: "Secondary Admin",
      email: "secondary.admin.integration@example.test",
      phone: "919900000004",
      password: "Strong!Pass123",
      status: "active",
      adminTwoFactorEnabled: true,
    });

    const token = generateAdminAccessToken(secondary);
    const response = await supertest(app)
      .get("/api/v1/admin/settings")
      .set("Cookie", `kj_admin_access_token=${token}`);
    assert.equal(response.status, 403);
    assert.match(response.body.message, /not assigned/i);

    const forgedPublicAdminToken = jwt.sign(
      {
        userId: secondary._id,
        role: "admin",
        tokenVersion: 0,
      },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: "5m" }
    );
    const publicCookieResponse = await supertest(app)
      .get("/api/v1/admin/settings")
      .set("Cookie", `kj_admin_access_token=${forgedPublicAdminToken}`);
    assert.equal(publicCookieResponse.status, 401);
    assert.equal(publicCookieResponse.body.code, "ADMIN_SESSION_INVALID");
  });

  test("production incidents are grouped atomically and redact personal data", async () => {
    const error = new Error(
      "Payment callback failed for candidate@example.test with token=top-secret"
    );
    const req = {
      method: "POST",
      originalUrl: "/api/v1/candidate/billing/ccavenue/return?order=private",
      requestId: "integration-incident-request",
    };

    await Promise.all(
      Array.from({ length: 10 }, () =>
        recordOperationalIncident({
          error,
          req,
          statusCode: 503,
          code: "PAYMENT_CALLBACK_FAILED",
        })
      )
    );

    const incidents = await OperationalIncident.find({
      code: "PAYMENT_CALLBACK_FAILED",
    }).lean();
    assert.equal(incidents.length, 1);
    assert.equal(incidents[0].count, 10);
    assert.equal(incidents[0].severity, "critical");
    assert.equal(
      incidents[0].path,
      "/api/v1/candidate/billing/ccavenue/return"
    );
    assert.doesNotMatch(incidents[0].message, /candidate@example\.test|top-secret/);
    assert.match(incidents[0].message, /\[email\]|\[redacted\]/);
  });
});
