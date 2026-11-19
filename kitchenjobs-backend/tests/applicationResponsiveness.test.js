import test from "node:test";
import assert from "node:assert/strict";
import { buildResponsivenessSummary, getApplicationResponsiveness } from "../utils/applicationResponsiveness.js";

const now = new Date("2026-11-19T12:00:00.000Z");

test("derives a historical first response from the application timeline", () => {
  const result = getApplicationResponsiveness({
    status: "under_review",
    appliedAt: "2026-11-18T08:00:00.000Z",
    timeline: [
      { status: "applied", at: "2026-11-18T08:00:00.000Z" },
      { status: "under_review", at: "2026-11-18T14:00:00.000Z" },
    ],
  }, now);
  assert.equal(result.awaitingResponse, false);
  assert.equal(result.elapsedHours, 6);
  assert.equal(result.firstRespondedAt.toISOString(), "2026-11-18T14:00:00.000Z");
});
test("labels an unanswered application after 48 hours as urgent", () => {
  const result = getApplicationResponsiveness({ status: "applied", appliedAt: "2026-11-16T12:00:00.000Z" }, now);
  assert.equal(result.awaitingResponse, true);
  assert.equal(result.urgency, "urgent");
  assert.equal(result.elapsedHours, 72);
});

test("builds aggregate response metrics without personal data", () => {
  const summary = buildResponsivenessSummary([
    { status: "applied", appliedAt: "2026-11-18T11:00:00.000Z" },
    { status: "applied", appliedAt: "2026-11-16T12:00:00.000Z" },
    { status: "viewed", appliedAt: "2026-11-19T08:00:00.000Z", timeline: [{ status: "viewed", at: "2026-11-19T10:00:00.000Z" }] },
  ], now);
  assert.deepEqual(summary, {
    awaitingResponse: 2,
    overdue24Hours: 2,
    overdue48Hours: 1,
    responded: 1,
    responseRate: 33,
    medianResponseHours: 2,
  });
  assert.equal("candidateName" in summary, false);
});

