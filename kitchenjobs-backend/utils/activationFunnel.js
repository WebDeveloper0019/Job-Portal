export const funnelRate = (value, base) => {
  const numerator = Number(value || 0);
  const denominator = Number(base || 0);
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
};

export const buildFunnelStages = (stages = []) => {
  const base = Number(stages[0]?.count || 0);
  return stages.map((stage, index) => ({
    key: stage.key,
    label: stage.label,
    count: Number(stage.count || 0),
    fromStartPercent: funnelRate(stage.count, base),
    fromPreviousPercent: index === 0
      ? 100
      : funnelRate(stage.count, stages[index - 1]?.count),
  }));
};

