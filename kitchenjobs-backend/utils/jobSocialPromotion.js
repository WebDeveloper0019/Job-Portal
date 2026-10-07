const clientOrigin = () => String(process.env.CLIENT_URL || "https://kitchenjobs.in").replace(/\/+$/, "");

const cleanLine = (value) => String(value || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();

export const jobSocialPromotionEligibility = (job, now = new Date()) => {
  if (job?.socialPromotion?.allowed === false) return { eligible: false, reason: "The recruiter did not permit external promotion for this opportunity." };
  if (job?.status !== "active") return { eligible: false, reason: "Only active opportunities can be promoted." };
  if (job?.moderationStatus !== "approved") return { eligible: false, reason: "Only admin-approved opportunities can be promoted." };
  if (job?.isFilled) return { eligible: false, reason: "Filled opportunities cannot be promoted." };
  if (job?.expiresAt && new Date(job.expiresAt) <= now) return { eligible: false, reason: "Expired opportunities cannot be promoted." };
  if (job?.jobType === "internship" && job?.internshipDetails?.applicationDeadline && new Date(job.internshipDetails.applicationDeadline) <= now) {
    return { eligible: false, reason: "This internship application deadline has passed." };
  }
  return { eligible: true, reason: "This opportunity is ready for admin-reviewed LinkedIn sharing." };
};

export const buildJobSocialDestinationUrl = (job) => {
  const section = job?.jobType === "internship" ? "internships" : "jobs";
  const url = new URL(`/en/${section}/${encodeURIComponent(job.slug)}`, `${clientOrigin()}/`);
  url.searchParams.set("utm_source", "linkedin");
  url.searchParams.set("utm_medium", "social");
  url.searchParams.set("utm_campaign", "job_share");
  url.searchParams.set("utm_content", String(job.publicId || job._id || "opportunity"));
  return url.toString();
};

const salaryLine = (salary = {}) => {
  if (salary.isDisclosed === false || (!salary.min && !salary.max)) return "";
  const amount = salary.min && salary.max
    ? `₹${salary.min.toLocaleString("en-IN")}–₹${salary.max.toLocaleString("en-IN")}`
    : salary.min
      ? `₹${salary.min.toLocaleString("en-IN")}+`
      : `Up to ₹${salary.max.toLocaleString("en-IN")}`;
  return `💰 ${amount} per ${salary.period || "month"}`;
};

export const buildLinkedInJobCaption = (job, destinationUrl = buildJobSocialDestinationUrl(job)) => {
  const internship = job?.jobType === "internship";
  const location = [job?.location?.city, job?.location?.state].map(cleanLine).filter(Boolean).join(", ");
  const experience = job?.experience?.level === "fresher"
    ? "Freshers welcome"
    : job?.experience?.min !== undefined && job?.experience?.max !== undefined
      ? `${job.experience.min}–${job.experience.max} years experience`
      : job?.experience?.min !== undefined
        ? `${job.experience.min}+ years experience`
        : "";
  const lines = [
    `${internship ? "🎓" : "🍳"} ${cleanLine(job?.title)} ${internship ? "internship" : "opportunity"}`,
    "",
    `${cleanLine(job?.company?.name || "A hospitality employer")} is hiring through KitchenJobs.`,
    location ? `📍 ${location}` : "",
    salaryLine(job?.salary),
    experience ? `💼 ${experience}` : "",
    job?.openings ? `👥 ${job.openings} opening${Number(job.openings) === 1 ? "" : "s"}` : "",
    "",
    `View the verified details and apply on KitchenJobs: ${destinationUrl}`,
    "",
    internship
      ? "#KitchenJobs #HospitalityInternship #CulinaryInternship #Internship"
      : "#KitchenJobs #HospitalityJobs #ChefJobs #Hiring",
  ];
  return lines.filter((line, index) => line || lines[index - 1]).join("\n").trim().slice(0, 3000);
};

export const normalizeLinkedInPostUrl = (value) => {
  try {
    const url = new URL(String(value || "").trim());
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (url.protocol !== "https:" || host !== "linkedin.com") return "";
    return url.toString();
  } catch {
    return "";
  }
};
