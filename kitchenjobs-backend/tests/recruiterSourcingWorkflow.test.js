import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("candidate search is read-only and filters active users before pagination", () => {
  const controller = source("controllers/recruiterCandidateController.js");
  const searchHandler = controller.slice(
    controller.indexOf("export const searchRecruiterCandidates"),
    controller.indexOf("export const saveRecruiterCandidate")
  );
  assert.doesNotMatch(searchHandler, /resumeSearchCredits"\),\s*\{\s*\$inc/);
  assert.match(searchHandler, /\$match: \{ "user\.status": "active" \}/);
  assert.match(searchHandler, /databaseSearchesAreFree: true/);
  assert.match(searchHandler, /jobMatchScore/);
  assert.match(searchHandler, /addJobEligibilityToFilter\(filter, job\)/);
  assert.match(searchHandler, /Application\.distinct\("candidate", \{ job: job\._id \}\)/);
  assert.match(searchHandler, /filter\._id = \{ \$nin: existingApplicantIds \}/);
});

test("job talent pool uses role eligibility and job-specific invite state", () => {
  const controller = source("controllers/recruiterCandidateController.js");
  const routes = source("routes/recruiterRoutes.js");
  assert.match(controller, /const buildJobRolePatterns = \(job\)/);
  assert.match(controller, /"jobPreferences\.preferredRoles"/);
  assert.match(controller, /"experience\.title"/);
  assert.match(controller, /jobInviteMap\[String\(candidate\._id\)\]/);
  assert.match(controller, /candidate: formatCandidate\(candidate, relation, job, existing\)/);
  assert.match(controller, /name: unlocked \? user\.name \|\| "Candidate" : maskName\(user\.name\)/);
  assert.match(controller, /identityMasked: !unlocked/);
  assert.match(controller, /unlockCreditsRemaining/);
  assert.match(routes, /router\.get\("\/candidates\/:candidateId", getRecruiterCandidateProfile\)/);
});

test("candidate identity unlock consumes one credit once and returns protected previews", () => {
  const controller = source("controllers/recruiterCandidateController.js");
  const unlockHandler = controller.slice(
    controller.indexOf("export const unlockRecruiterCandidate"),
    controller.indexOf("export const downloadRecruiterCandidateResume")
  );
  assert.match(unlockHandler, /existingRelation\?\.unlocked/);
  assert.match(unlockHandler, /getActiveRecruiterCreditFilter\("candidateUnlocks"\)/);
  assert.match(unlockHandler, /"plan\.candidateUnlocks": -1/);
  assert.match(controller, /const formatCandidateProfile/);
  assert.match(controller, /protectedKeys = new Set\(\["url", "credentialUrl", "credentialId"\]\)/);
  assert.match(controller, /redactProfileText/);
});

test("paid match actions are POST requests with idempotent credit usage", () => {
  const routes = source("routes/recruiterRoutes.js");
  const controller = source("controllers/recruiterController.js");
  const creditUtility = source("utils/consumeRecruiterCredit.js");
  assert.match(routes, /router\.post\("\/jobs\/:jobId\/ai-ranking"/);
  assert.match(routes, /router\.post\("\/applications\/:applicationId\/ai-insights"/);
  assert.match(controller, /req\.get\("Idempotency-Key"\)/);
  assert.match(creditUtility, /withTransaction/);
  assert.match(creditUtility, /RecruiterCreditUsage/);
});

test("application resumes use an authorized short-lived signed URL", () => {
  const routes = source("routes/recruiterRoutes.js");
  const controller = source("controllers/recruiterController.js");
  assert.match(routes, /applications\/:applicationId\/resume-url/);
  assert.match(controller, /getRecruiterApplicationResume/);
  assert.match(controller, /getR2SignedUrl\(resumeKey, 60 \* 5/);
  assert.match(controller, /Cache-Control", "private, no-store/);
});

test("sourcing workflow persists invitations, messages, assignments and offers", () => {
  const recruiterRoutes = source("routes/recruiterRoutes.js");
  const candidateRoutes = source("routes/candidateRoutes.js");
  const workflow = source("controllers/hiringWorkflowController.js");
  assert.match(recruiterRoutes, /candidateId\/invite/);
  assert.match(recruiterRoutes, /applicationId\/messages/);
  assert.match(recruiterRoutes, /applicationId\/assignments/);
  assert.match(recruiterRoutes, /applicationId\/offer/);
  assert.match(candidateRoutes, /hiring-inbox/);
  assert.match(candidateRoutes, /assignmentId\/submission/);
  assert.match(candidateRoutes, /offerId\/respond/);
  assert.match(workflow, /HiringConversation/);
  assert.match(workflow, /CandidateAssignment/);
  assert.match(workflow, /OfferLetter/);
});
