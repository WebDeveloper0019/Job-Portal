export const CANDIDATE_INTERVIEW_ACTIONS = Object.freeze([
  "confirm",
  "request_reschedule",
  "cannot_attend",
  "need_location_help",
  "attended",
  "recruiter_did_not_attend",
  "interview_postponed",
]);

export const RECRUITER_INTERVIEW_ATTENDANCE_ACTIONS = Object.freeze([
  "attended",
  "candidate_did_not_attend",
  "recruiter_did_not_attend",
  "interview_postponed",
]);

export const normalizeInterviewNote = (value, maxLength = 500) =>
  String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

export const deriveInterviewCoordinationStatus = (interview = {}) => {
  if (interview.status === "cancelled") return "cancelled";

  const candidateAttendance = interview.attendance?.candidate?.status || "pending";
  const recruiterAttendance = interview.attendance?.recruiter?.status || "pending";
  const recorded = [candidateAttendance, recruiterAttendance].filter(
    (value) => value !== "pending"
  );

  if (recorded.length === 2 && candidateAttendance !== recruiterAttendance) {
    return "disputed";
  }
  if (candidateAttendance === "attended" && recruiterAttendance === "attended") {
    return "completed";
  }
  if (recorded.length === 1) return "attendance_pending_confirmation";
  if (recorded.includes("candidate_no_show")) return "candidate_no_show";
  if (recorded.includes("recruiter_no_show")) return "recruiter_no_show";
  if (recorded.includes("postponed")) return "postponed";

  const response = interview.candidateResponse?.status || "pending";
  if (response === "confirmed") return "confirmed";
  if (response === "reschedule_requested") return "reschedule_requested";
  if (response === "cannot_attend") return "cannot_attend";
  if (response === "location_help") return "location_help";
  return interview.status === "rescheduled" ? "rescheduled" : "awaiting_confirmation";
};

export const candidateInterviewView = (interview) => {
  if (!interview?.scheduledAt) return interview || null;
  const plain = interview?.toObject?.() || interview;
  return {
    status: plain.status,
    coordinationStatus:
      plain.coordinationStatus || deriveInterviewCoordinationStatus(plain),
    scheduledAt: plain.scheduledAt,
    mode: plain.mode,
    location: plain.location,
    meetingLink: plain.meetingLink,
    notes: plain.notes,
    contactName: plain.contactName,
    contactInstructions: plain.contactInstructions,
    scheduleVersion: plain.scheduleVersion || 1,
    candidateResponse: plain.candidateResponse,
    attendance: {
      candidate: plain.attendance?.candidate,
      recruiter: {
        status: plain.attendance?.recruiter?.status,
        recordedAt: plain.attendance?.recruiter?.recordedAt,
      },
    },
    scheduleHistory: (plain.scheduleHistory || []).map(
      ({ scheduledAt, mode, location, meetingLink, changedAt }) => ({
        scheduledAt,
        mode,
        location,
        meetingLink,
        changedAt,
      })
    ),
  };
};

export const applyInterviewSchedule = ({ existing = {}, schedule, changedBy, now = new Date() }) => {
  const hadSchedule = Boolean(existing.scheduledAt);
  const history = [...(existing.scheduleHistory || [])];
  if (hadSchedule) {
    history.push({
      scheduledAt: existing.scheduledAt,
      mode: existing.mode,
      location: existing.location,
      meetingLink: existing.meetingLink,
      changedAt: now,
      changedBy,
    });
  }
  return {
    ...existing,
    ...schedule,
    status: hadSchedule ? "rescheduled" : "scheduled",
    coordinationStatus: hadSchedule ? "rescheduled" : "awaiting_confirmation",
    scheduleVersion: hadSchedule ? Number(existing.scheduleVersion || 1) + 1 : 1,
    candidateResponse: { status: "pending" },
    attendance: {
      candidate: { status: "pending" },
      recruiter: { status: "pending" },
    },
    scheduleHistory: history.slice(-20),
    rescheduledAt: hadSchedule ? now : undefined,
    cancelledAt: undefined,
    cancellationReason: undefined,
    reminderSentAt: undefined,
    reminder24SentAt: undefined,
    reminder2SentAt: undefined,
    followupSentAt: undefined,
  };
};

