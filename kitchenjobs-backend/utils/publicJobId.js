import crypto from "crypto";

const publicIdPattern =
  /(?:^|-)((?:job|intern)-(?:\d{3}|[a-f0-9]{10}))$/i;

export const getPublicIdPrefix = (jobType) =>
  jobType === "internship" ? "intern" : "job";

export const generatePublicJobId = (jobType) =>
  `${getPublicIdPrefix(jobType)}-${crypto.randomBytes(5).toString("hex")}`;

export const extractPublicJobId = (value) => {
  const match = String(value || "").trim().toLowerCase().match(publicIdPattern);
  return match?.[1] || "";
};

export const isValidPublicJobUrl = (value) => Boolean(extractPublicJobId(value));

export const getPublicIdType = (publicId) =>
  String(publicId).startsWith("intern-") ? "internship" : "job";
