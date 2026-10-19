import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  getActiveRecruiterCreditFilter,
  getRecruiterPlanEntitlements,
} from "../utils/recruiterPlans.js";
import {
  buildCompanyJobAccessFilter,
  membershipCan,
  membershipCanAccessJob,
} from "../utils/companyWorkspace.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("expired recruiter plans lose paid entitlements and atomic credit eligibility", () => {
  const expired = getRecruiterPlanEntitlements({
    name: "Growth",
    expiresAt: new Date(Date.now() - 60_000),
    candidateUnlocks: 200,
    resumeSearchCredits: 1000,
    aiCredits: 1000,
  });

  assert.equal(expired.name, "Free");
  assert.equal(expired.expired, true);
  assert.equal(expired.candidateUnlocks, 0);
  assert.equal(expired.resumeSearchCredits, 0);
  assert.equal(expired.aiCredits, 0);

  const filter = getActiveRecruiterCreditFilter("candidateUnlocks");
  assert.deepEqual(filter["plan.candidateUnlocks"], { $gt: 0 });
  assert.ok(filter.$or.some((entry) => entry["plan.expiresAt"]?.$gt));
  assert.ok(filter.$or.some((entry) => entry["plan.expiresAt"] === null));
});

test("company roles and outlet scopes enforce least privilege", () => {
  assert.equal(membershipCan({ role: "viewer" }, "application:manage"), false);
  assert.equal(membershipCan({ role: "interviewer" }, "interview:feedback"), true);
  assert.equal(membershipCan({ role: "hiring_manager" }, "application:view"), true);
  assert.equal(membershipCan({ role: "hiring_manager" }, "application:manage"), true);

  const membership = {
    company: "company-1",
    status: "active",
    role: "recruiter",
    outletScope: ["outlet-1"],
  };
  assert.equal(
    membershipCanAccessJob(
      membership,
      { companyId: "company-1", outletId: "outlet-1" },
      "application:manage"
    ),
    true
  );
  assert.equal(
    membershipCanAccessJob(
      membership,
      { companyId: "company-1", outletId: "outlet-2" },
      "application:manage"
    ),
    false
  );
  assert.deepEqual(
    buildCompanyJobAccessFilter(membership, "company-1", "job:view"),
    { companyId: "company-1", outletId: { $in: ["outlet-1"] } }
  );
});

test("recruiter application mutations require action-specific permissions", async () => {
  const controller = await read("../controllers/recruiterController.js");

  assert.match(
    controller,
    /updateRecruiterApplicationStatus[\s\S]*?getRecruiterApplicationOrThrow\([\s\S]*?"application:manage"/
  );
  assert.match(
    controller,
    /action === "feedback"[\s\S]*?\["interview:feedback", "application:manage"\]/
  );
  assert.match(controller, /membershipCanAccessJob\(membership, job, requiredPermissions\)/);
  assert.match(controller, /buildCompanyJobAccessFilter/);
});

test("company ownership cannot be orphaned and transfer is transactional", async () => {
  const controller = await read("../controllers/companyController.js");
  const membershipModel = await read("../models/CompanyMembership.js");

  assert.match(controller, /Transfer ownership to another active member/);
  assert.match(controller, /session\.withTransaction/);
  assert.match(controller, /currentOwner\.role = "admin"/);
  assert.match(controller, /nextOwner\.role = "owner"/);
  assert.match(
    membershipModel,
    /partialFilterExpression: \{ role: "owner" \}/
  );
});

test("application quota and unlock consumption are transactionally serialized", async () => {
  const applicationController = await read("../controllers/applicationController.js");
  const candidateController = await read("../controllers/recruiterCandidateController.js");
  const candidateModel = await read("../models/Candidate.js");
  const relationModel = await read("../models/RecruiterCandidate.js");

  assert.match(applicationController, /session\.withTransaction/);
  assert.match(applicationController, /"applicationQuota\.count": \{ \$lt: applicationLimit \}/);
  assert.match(
    applicationController,
    /updatePipeline: true/,
    "Mongoose aggregation-pipeline updates must explicitly enable updatePipeline"
  );
  assert.match(applicationController, /Application\.create\(\[applicationPayload\], \{ session \}\)/);
  assert.match(candidateModel, /applicationQuota:/);

  assert.match(candidateController, /session\.withTransaction/);
  assert.match(candidateController, /getActiveRecruiterCreditFilter\("candidateUnlocks"\)/);
  assert.doesNotMatch(
    candidateController,
    /_id: entitlementRecruiter\._id,\s*user: req\.user\._id/
  );
  assert.match(candidateController, /"resume\.views": 1/);
  assert.match(relationModel, /viewCountedAt: Date/);
});

test("admin access requires MFA, verified passkeys, assignment and dashboard access", async () => {
  const auth = await read("../controllers/adminAuthController.js");
  const routes = await read("../routes/adminRoutes.js");

  assert.match(auth, /ADMIN_2FA_SETUP_REQUIRED/);
  assert.match(auth, /Admin 2FA is mandatory/);
  assert.doesNotMatch(
    auth,
    /if \(!user\.adminTwoFactorEnabled\)[\s\S]{0,300}issueAdminSession/
  );
  assert.doesNotMatch(auth, /requireUserVerification: false/);
  assert.doesNotMatch(auth, /userVerification: "preferred"/);
  assert.match(auth, /buildAdminPayloadWithAccess/);
  assert.match(auth, /isOwner: access\.isOwner/);
  assert.match(auth, /modules: access\.modules/);
  assert.match(
    routes,
    /"\/dashboard\/overview",\s*requireAdminAccess\("dashboard"\)/
  );
});
