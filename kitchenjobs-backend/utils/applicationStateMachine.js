import ApiError from "./ApiError.js";

export const APPLICATION_TRANSITIONS = Object.freeze({
  applied: ["viewed", "under_review", "rejected"],
  viewed: ["under_review", "shortlisted", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["interview_scheduled", "rejected"],
  interview_scheduled: ["offer", "rejected"],
  offer: ["hired", "rejected"],
  hired: [],
  rejected: [],
  withdrawn: [],
});

export const getAllowedApplicationTransitions = (status) =>
  APPLICATION_TRANSITIONS[status] || [];

export const assertApplicationTransition = (currentStatus, nextStatus, payload = {}) => {
  const allowed = getAllowedApplicationTransitions(currentStatus);
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      409,
      `Application cannot move from ${currentStatus} to ${nextStatus}.`,
      {
        code: "INVALID_APPLICATION_TRANSITION",
        details: { currentStatus, nextStatus, allowedStatuses: allowed },
      }
    );
  }

  if (nextStatus === "interview_scheduled") {
    const interview = payload.interview || {};
    const scheduledAt = new Date(interview.scheduledAt);
    if (
      !interview.scheduledAt ||
      !Number.isFinite(scheduledAt.getTime()) ||
      scheduledAt <= new Date() ||
      !["online", "in_person", "phone"].includes(interview.mode)
    ) {
      throw new ApiError(400, "Schedule a future interview date and choose a valid interview mode.", {
        code: "INTERVIEW_DETAILS_REQUIRED",
      });
    }
  }
};
