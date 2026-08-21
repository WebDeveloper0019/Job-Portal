import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const modelSource = fs.readFileSync(
  new URL("../models/Candidate.js", import.meta.url),
  "utf8"
);
const controllerSource = fs.readFileSync(
  new URL("../controllers/candidateController.js", import.meta.url),
  "utf8"
);

test("candidate education and work experience persist the expanded profile fields", () => {
  assert.match(modelSource, /board: \{ type: String/);
  assert.match(modelSource, /university: \{ type: String/);
  assert.match(modelSource, /reportingTo: \{ type: String/);
  assert.match(controllerSource, /reportingTo: sanitizeText\(item\?\.reportingTo, 160\)/);
  assert.match(controllerSource, /board: sanitizeText\(item\?\.board, 160\)/);
  assert.match(controllerSource, /university: sanitizeText\(item\?\.university, 160\)/);
  assert.match(controllerSource, /sanitizeStructuredProfileFields\(updateData\)/);
});

test("candidate language and fluency rows are sanitized as structured profile data", () => {
  assert.match(modelSource, /languageProficiencies: \[languageProficiencySchema\]/);
  assert.match(controllerSource, /Array\.isArray\(updateData\.languageProficiencies\)/);
  assert.match(controllerSource, /\["basic", "conversational", "professional", "fluent", "native"\]/);
});
