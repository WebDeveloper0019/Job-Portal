const SLA_HOURS = {
  normal: { response: 24, resolution: 72 },
  high: { response: 4, resolution: 24 },
  urgent: { response: 1, resolution: 8 },
};

const addHours = (date, hours) => new Date(date.getTime() + hours * 60 * 60 * 1000);

export const supportSlaFor = (priority = "normal", from = new Date()) => {
  const policy = SLA_HOURS[priority] || SLA_HOURS.normal;
  return {
    responseDueAt: addHours(from, policy.response),
    resolutionDueAt: addHours(from, policy.resolution),
  };
};

export const supportPriorityRankExpression = {
  $switch: {
    branches: [
      { case: { $eq: ["$priority", "urgent"] }, then: 3 },
      { case: { $eq: ["$priority", "high"] }, then: 2 },
    ],
    default: 1,
  },
};
