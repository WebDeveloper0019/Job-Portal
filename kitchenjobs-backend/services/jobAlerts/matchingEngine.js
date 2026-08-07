const tokens = (values) => [...new Set((Array.isArray(values) ? values : [values]).flatMap((value) => String(value || "").toLowerCase().split(/[^a-z0-9]+/)).filter((value) => value.length > 1))];
const overlap = (a, b) => { const right = new Set(tokens(b)); const left = tokens(a); return left.length ? left.filter((item) => right.has(item)).length / left.length : null; };
const annual = (value, period) => Number(value || 0) * (period === "yearly" ? 1 : period === "monthly" ? 12 : period === "daily" ? 365 : 2080);

export const evaluateJobMatch = (candidate, job, config) => {
  const preferences = candidate.jobPreferences || {};
  const preferredTypes = preferences.jobTypes || [];
  if (preferredTypes.length && !preferredTypes.includes(job.jobType)) return { eligible: false, score: 0, reason: "employment_type" };
  if (!candidate.openToWork || preferences.availabilityStatus === "not_looking") return { eligible: false, score: 0, reason: "availability" };

  const weights = config.weights || {};
  const factors = {};
  const add = (name, value, applicable = true) => { if (applicable) factors[name] = { value: Math.max(0, Math.min(1, value)), weight: Number(weights[name] || 0) }; };
  const roleSources = [...(preferences.preferredRoles || []), candidate.headline, ...(candidate.experience || []).map((item) => item.title)];
  const roleRatio = overlap(roleSources, [
    job.canonicalRoleName,
    job.canonicalRoleKey,
    job.title,
    job.category,
  ]);
  add("role", roleRatio ?? 0, Boolean(job.canonicalRoleName || job.title || job.category));
  const skillRatio = overlap(job.skills, [...(candidate.skills || []), ...(candidate.cuisineSpecializations || []), ...(candidate.certificates || [])]);
  add("skills", skillRatio ?? 0, (job.skills || []).length > 0);
  const requiredMonths = Number(job.experience?.min || 0) * 12;
  add("experience", requiredMonths ? Math.min(Number(candidate.totalExperienceMonths || 0) / requiredMonths, 1) : 1);
  const candidateLocations = [...(preferences.preferredLocations || []), candidate.currentCity];
  const locationRatio = overlap(candidateLocations, [job.location?.city, job.location?.state, job.location?.country]);
  add("location", locationRatio ? 1 : preferences.willingToRelocate ? 0.65 : 0, Boolean(job.location?.city));
  const offeredMax = annual(job.salary?.max || job.salary?.min, job.salary?.period);
  const expectedMin = annual(preferences.expectedSalaryMin, preferences.salaryPeriod);
  add("salary", !offeredMax || !expectedMin ? 1 : offeredMax >= expectedMin ? 1 : offeredMax / expectedMin, Boolean(offeredMax || expectedMin));
  add("employmentType", preferredTypes.length ? 1 : 0.8);
  const industryRatio = overlap(preferences.preferredIndustries, job.company?.industry);
  add("industry", industryRatio ?? 0, (preferences.preferredIndustries || []).length > 0);
  const departmentRatio = overlap(candidate.hospitalityDepartments, job.category);
  add("department", departmentRatio ?? 0, (candidate.hospitalityDepartments || []).length > 0);
  const educationRatio = overlap(candidate.education?.map((item) => [item.level, item.course]), job.requirements);
  add("education", educationRatio ?? 1, Boolean(candidate.education?.length));
  const languageRatio = overlap(candidate.languages, job.requirements);
  add("languages", languageRatio ?? 1, Boolean(candidate.languages?.length));
  const available = !preferences.availableFrom || new Date(preferences.availableFrom) <= new Date(Date.now() + 30 * 86400000);
  add("availability", available ? 1 : 0.4);
  const totalWeight = Object.values(factors).reduce((sum, item) => sum + item.weight, 0) || 1;
  const score = Math.round(Object.values(factors).reduce((sum, item) => sum + item.value * item.weight, 0) / totalWeight * 100);
  return { eligible: score >= Number(config.minimumScore || 65), score, breakdown: Object.fromEntries(Object.entries(factors).map(([key, value]) => [key, Math.round(value.value * 100)])) };
};
