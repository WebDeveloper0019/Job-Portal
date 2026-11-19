import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  APPLICATION_REJECTION_REASONS,
  JOB_CLOSURE_REASONS,
  getCandidateOutcomeMessage,
  getRemainingApplicationReason,
  normalizeCandidateMessage,
} from "../utils/hiringOutcomes.js";

const read = (relativePath) => fs.readFileSync(path.resolve(import.meta.dirname, relativePath), "utf8");

test("hiring outcomes use bounded known reason codes and bilingual candidate copy", () => {
  assert.ok(JOB_CLOSURE_REASONS.includes("position_filled"));
  assert.ok(APPLICATION_REJECTION_REASONS.includes("skills_mismatch"));
  assert.equal(getRemainingApplicationReason("position_filled"), "position_filled");
  assert.match(getCandidateOutcomeMessage("hiring_cancelled", "en"), /cancelled/i);
  assert.match(getCandidateOutcomeMessage("hiring_cancelled", "hi"), /भर्ती/);
  assert.equal(normalizeCandidateMessage("Hello\n  candidate"), "Hello candidate");
  assert.equal(normalizeCandidateMessage("x".repeat(700)).length, 500);
});

test("job closure requires confirmation, records one transaction and finalizes only open applications", () => {
  const controller = read("../controllers/recruiterController.js");
  assert.match(controller, /OUTCOME_CONFIRMATION_REQUIRED/);
  assert.match(controller, /runMongoTransaction/);
  assert.match(controller, /openStatuses\.has\(application\.status\)/);
  assert.match(controller, /closureOutcome/);
  assert.match(controller, /alreadyFinalized/);
  assert.match(controller, /const customizedMessage = isSelected \? "" : candidateMessage/);
  assert.match(controller, /dedupe: true/);
});

test("candidate application responses exclude private recruiter notes", () => {
  const controller = read("../controllers/applicationController.js");
  const formatter = controller.slice(
    controller.indexOf("const formatApplicationCard"),
    controller.indexOf("export const applyToJob")
  );
  assert.match(formatter, /recruiterDecision/);
  assert.doesNotMatch(formatter, /internalNote/);
});

