import assert from "node:assert/strict";
import test from "node:test";
import {
  applyInterviewSchedule,
  candidateInterviewView,
  deriveInterviewCoordinationStatus,
} from "../utils/interviewCoordination.js";

test("a candidate confirmation applies only to the current schedule", () => {
  const first = applyInterviewSchedule({
    existing: {},
    schedule: { scheduledAt: new Date("2026-12-01T10:00:00Z"), mode: "online" },
    changedBy: "user-1",
  });
  first.candidateResponse = { status: "confirmed", scheduleVersion: 1 };
  const changed = applyInterviewSchedule({
    existing: first,
    schedule: { scheduledAt: new Date("2026-12-02T10:00:00Z"), mode: "online" },
    changedBy: "user-1",
  });
  assert.equal(changed.scheduleVersion, 2);
  assert.equal(changed.candidateResponse.status, "pending");
  assert.equal(changed.coordinationStatus, "rescheduled");
  assert.equal(changed.scheduleHistory.length, 1);
});

test("one-sided no-show record waits for independent confirmation", () => {
  assert.equal(deriveInterviewCoordinationStatus({
    attendance: { candidate: { status: "pending" }, recruiter: { status: "candidate_no_show" } },
  }), "attendance_pending_confirmation");
});

test("matching attendance completes interview and conflicting attendance is disputed", () => {
  assert.equal(deriveInterviewCoordinationStatus({
    attendance: { candidate: { status: "attended" }, recruiter: { status: "attended" } },
  }), "completed");
  assert.equal(deriveInterviewCoordinationStatus({
    attendance: { candidate: { status: "recruiter_no_show" }, recruiter: { status: "attended" } },
  }), "disputed");
});

test("candidate view does not expose recruiter private notes", () => {
  const view = candidateInterviewView({
    scheduledAt: new Date("2026-12-01T10:00:00Z"),
    attendance: { recruiter: { status: "attended", privateNote: "private" } },
  });
  assert.equal(view.attendance.recruiter.status, "attended");
  assert.equal("privateNote" in view.attendance.recruiter, false);
});
