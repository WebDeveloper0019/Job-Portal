export const CANDIDATE_OFFER_ACTIONS = Object.freeze([
  "accept_offer",
  "decline_offer",
  "report_incorrect",
  "confirm_joined",
  "joining_postponed",
  "did_not_join",
  "employer_did_not_honour",
]);

export const RECRUITER_PLACEMENT_ACTIONS = Object.freeze([
  "send_offer",
  "withdraw_offer",
  "confirm_joining",
]);

export const RECRUITER_JOINING_RESPONSES = Object.freeze([
  "joined",
  "not_joined",
  "postponed",
]);

export const FINAL_PLACEMENT_STATUSES = Object.freeze([
  "verified",
  "offer_declined",
  "offer_withdrawn",
  "did_not_join",
  "disputed",
]);

export const normalizePlacementNote = (value, maxLength = 500) =>
  String(value || "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

export const normalizeJoiningDate = (value, now = new Date()) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  const latest = new Date(now.getTime() + 366 * 24 * 60 * 60 * 1000);
  if (date > latest) return null;
  return date;
};

export const derivePlacementStatus = (outcome = {}) => {
  if (outcome.withdrawnAt) return "offer_withdrawn";
  if (outcome.candidateResponse?.status === "declined") return "offer_declined";
  if (outcome.candidateResponse?.status === "details_incorrect") return "disputed";
  if (outcome.candidateJoining?.status === "employer_did_not_honour") return "disputed";

  const candidate = outcome.candidateJoining?.status;
  const recruiter = outcome.recruiterJoining?.status;
  if ((candidate === "joined" && recruiter === "not_joined") ||
      (candidate === "not_joined" && recruiter === "joined")) return "disputed";
  if (candidate === "not_joined" || recruiter === "not_joined") return "did_not_join";
  if (candidate === "joined" && recruiter === "joined") return "verified";
  if (candidate === "joined") return "candidate_confirmed";
  if (recruiter === "joined") return "recruiter_confirmed";
  if (candidate === "postponed" || recruiter === "postponed") return "joining_scheduled";
  if (outcome.candidateResponse?.status === "accepted") return "offer_accepted";
  if (outcome.offer?.sentAt) return "offer_sent";
  return "not_started";
};

export const candidatePlacementView = (outcome) => {
  if (!outcome?.offer?.sentAt) return null;
  return {
    status: outcome.status,
    offer: {
      joiningDate: outcome.offer.joiningDate,
      candidateMessage: outcome.offer.candidateMessage,
      sentAt: outcome.offer.sentAt,
    },
    candidateResponse: outcome.candidateResponse,
    candidateJoining: outcome.candidateJoining,
    recruiterJoining: {
      status: outcome.recruiterJoining?.status,
      confirmedAt: outcome.recruiterJoining?.confirmedAt,
    },
    verifiedAt: outcome.verifiedAt,
    disputedAt: outcome.disputedAt,
    history: (outcome.history || []).map(({ action, actorRole, note, at }) => ({ action, actorRole, note, at })),
  };
};
