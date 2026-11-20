import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  candidatePlacementView,
  derivePlacementStatus,
  normalizeJoiningDate,
  normalizePlacementNote,
} from "../utils/placementOutcomes.js";

const read = (relativePath) => fs.readFileSync(path.resolve(import.meta.dirname, relativePath), "utf8");

test("placement status requires matching candidate and recruiter joining confirmations", () => {
  const base = { offer: { sentAt: new Date() }, candidateResponse: { status: "accepted" } };
  assert.equal(derivePlacementStatus(base), "offer_accepted");
  assert.equal(derivePlacementStatus({ ...base, candidateJoining: { status: "joined" } }), "candidate_confirmed");
  assert.equal(derivePlacementStatus({ ...base, candidateJoining: { status: "joined" }, recruiterJoining: { status: "joined" } }), "verified");
  assert.equal(derivePlacementStatus({ ...base, candidateJoining: { status: "joined" }, recruiterJoining: { status: "not_joined" } }), "disputed");
});

test("candidate placement response excludes private recruiter fields", () => {
  const view = candidatePlacementView({
    status: "offer_sent",
    offer: { sentAt: new Date(), joiningDate: new Date(), candidateMessage: "Welcome", privateRecruiterNote: "private" },
    recruiterJoining: { status: "pending", privateNote: "private" },
    history: [{ action: "send_offer", actorRole: "recruiter", note: "Visible", by: "secret", at: new Date() }],
  });
  assert.equal(view.offer.candidateMessage, "Welcome");
  assert.equal("privateRecruiterNote" in view.offer, false);
  assert.equal("privateNote" in view.recruiterJoining, false);
  assert.equal("by" in view.history[0], false);
});

test("placement inputs are bounded and joining dates cannot exceed one year", () => {
  const now = new Date("2026-11-19T00:00:00.000Z");
  assert.equal(normalizePlacementNote("Hello\n candidate"), "Hello candidate");
  assert.equal(normalizePlacementNote("x".repeat(700)).length, 500);
  assert.ok(normalizeJoiningDate("2027-01-01", now));
  assert.equal(normalizeJoiningDate("2028-01-01", now), null);
});

test("placement APIs preserve audit history and never auto-penalize either account", () => {
  const recruiter = read("../controllers/recruiterController.js");
  const candidate = read("../controllers/applicationController.js");
  assert.match(recruiter, /Existing offer history cannot be overwritten/);
  assert.match(recruiter, /outcome\.history\.push/);
  assert.match(candidate, /outcome\.history\.push/);
  assert.doesNotMatch(recruiter, /penalty|suspend.*did_not_join/i);
  assert.doesNotMatch(candidate, /penalty|suspend.*did_not_join/i);
});
