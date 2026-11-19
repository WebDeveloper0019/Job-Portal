const RESPONSE_STATUSES = new Set([
  "viewed",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "hired",
  "rejected",
]);

const validDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};
const earliestTimelineDate = (timeline = [], predicate) =>
  timeline.reduce((earliest, entry) => {
    if (!predicate(entry?.status)) return earliest;
    const at = validDate(entry?.at);
    if (!at) return earliest;
    return !earliest || at < earliest ? at : earliest;
  }, null);

export const getApplicationResponsiveness = (application, now = new Date()) => {
  const appliedAt = validDate(application?.appliedAt || application?.createdAt);
  const firstViewedAt =
    validDate(application?.responseTracking?.firstViewedAt) ||
    validDate(application?.recruiterActivity?.lastViewedAt) ||
    earliestTimelineDate(application?.timeline, (status) => status === "viewed");
  const firstRespondedAt =
    validDate(application?.responseTracking?.firstRespondedAt) ||
    earliestTimelineDate(application?.timeline, (status) => RESPONSE_STATUSES.has(status));
  const end = firstRespondedAt || validDate(now);
  const elapsedHours = appliedAt && end
    ? Math.max(0, (end.getTime() - appliedAt.getTime()) / 3_600_000)
    : 0;

  return {
    firstViewedAt,
    firstRespondedAt,
    awaitingResponse: !firstRespondedAt && application?.status === "applied",
    elapsedHours,
    urgency: !firstRespondedAt && elapsedHours >= 48
      ? "urgent"
      : !firstRespondedAt && elapsedHours >= 24
        ? "overdue"
        : "on_track",
  };
};

export const buildResponsivenessSummary = (applications = [], now = new Date()) => {
  const rows = applications.map((application) => getApplicationResponsiveness(application, now));
  const responseHours = rows
    .filter((row) => row.firstRespondedAt)
    .map((row) => row.elapsedHours)
    .sort((left, right) => left - right);
  const midpoint = Math.floor(responseHours.length / 2);
  const medianResponseHours = responseHours.length
    ? responseHours.length % 2
      ? responseHours[midpoint]
      : (responseHours[midpoint - 1] + responseHours[midpoint]) / 2
    : null;

  return {
    awaitingResponse: rows.filter((row) => row.awaitingResponse).length,
    overdue24Hours: rows.filter((row) => row.awaitingResponse && row.elapsedHours >= 24).length,
    overdue48Hours: rows.filter((row) => row.awaitingResponse && row.elapsedHours >= 48).length,
    responded: responseHours.length,
    responseRate: rows.length ? Math.round((responseHours.length / rows.length) * 100) : 0,
    medianResponseHours: medianResponseHours === null ? null : Math.round(medianResponseHours * 10) / 10,
  };
};

