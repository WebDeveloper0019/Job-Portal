import ApiError from "./ApiError.js";

const allowedTypes = new Set(["contact", "sales"]);
const allowedHiringRequirements = new Set([
  "Restaurant Hiring",
  "Hotel Hiring",
  "Cafe Hiring",
  "Cloud Kitchen Hiring",
  "Enterprise Hiring",
  "Bulk Recruitment",
]);

const emailPattern =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const namePattern = /^[\p{L}][\p{L}\p{M} .'-]{1,79}$/u;
const companyPattern =
  /^[\p{L}\p{N}][\p{L}\p{N}\p{M} &.,'()/-]{1,159}$/u;
const subjectPattern =
  /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .,'()&/_-]{4,119}$/u;
const phonePattern = /^\+?[\d\s()-]{7,20}$/;
const controlCharacterPattern =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const markupPattern =
  /<\s*\/?\s*[a-z][^>]*>|javascript\s*:|data\s*:\s*text\/html/i;
const linkPattern =
  /(?:https?:\/\/|www\.|(?:[a-z0-9-]+\.)+(?:com|in|org|net|co|io|me|biz|info|xyz|online|site|app|dev|ai)(?:[/?#:]|\b)|bit\.ly|tinyurl\.com|t\.me|wa\.me)/i;

const normalize = (value) =>
  typeof value === "string" ? value.normalize("NFKC").trim() : "";

const requireSafeLength = (value, field, min, max) => {
  if (value.length < min || value.length > max) {
    throw new ApiError(
      400,
      `${field} must be between ${min} and ${max} characters.`
    );
  }
};

const rejectUnsafeText = (value, field, { links = false } = {}) => {
  if (controlCharacterPattern.test(value) || markupPattern.test(value)) {
    throw new ApiError(400, `${field} contains unsupported content.`);
  }

  if (!links && linkPattern.test(value)) {
    throw new ApiError(400, `Links are not allowed in ${field.toLowerCase()}.`);
  }
};

const rejectLineBreaks = (value, field) => {
  if (/[\r\n]/.test(value)) {
    throw new ApiError(400, `${field} contains unsupported content.`);
  }
};

export const containsLink = (value) => linkPattern.test(normalize(value));

export const validateInquiry = (body = {}) => {
  const inquiry = {
    type: normalize(body.type).toLowerCase(),
    name: normalize(body.name),
    email: normalize(body.email).toLowerCase(),
    subject: normalize(body.subject),
    message: normalize(body.message),
    companyName: normalize(body.companyName),
    phone: normalize(body.phone),
    hiringRequirement: normalize(body.hiringRequirement),
    website: normalize(body.website),
  };

  // Honeypot: real users never see or populate this field.
  if (inquiry.website) {
    throw new ApiError(400, "Unable to submit this request.");
  }

  if (!allowedTypes.has(inquiry.type)) {
    throw new ApiError(400, "Invalid enquiry type.");
  }

  requireSafeLength(inquiry.name, "Name", 2, 80);
  rejectLineBreaks(inquiry.name, "Name");
  if (!namePattern.test(inquiry.name)) {
    throw new ApiError(400, "Enter a valid name.");
  }

  if (
    inquiry.email.length > 160 ||
    /[\r\n]/.test(inquiry.email) ||
    controlCharacterPattern.test(inquiry.email) ||
    !emailPattern.test(inquiry.email)
  ) {
    throw new ApiError(400, "Enter a valid email address.");
  }

  requireSafeLength(inquiry.message, "Message", 20, 2000);
  rejectUnsafeText(inquiry.message, "Message");

  if (inquiry.type === "contact") {
    requireSafeLength(inquiry.subject, "Subject", 5, 120);
    rejectLineBreaks(inquiry.subject, "Subject");
    rejectUnsafeText(inquiry.subject, "Subject");

    if (!subjectPattern.test(inquiry.subject)) {
      throw new ApiError(400, "Subject contains unsupported characters.");
    }
  }

  if (inquiry.type === "sales") {
    requireSafeLength(inquiry.companyName, "Company name", 2, 160);
    rejectLineBreaks(inquiry.companyName, "Company name");
    rejectUnsafeText(inquiry.companyName, "Company name");

    if (!companyPattern.test(inquiry.companyName)) {
      throw new ApiError(400, "Enter a valid company name.");
    }

    const digitCount = inquiry.phone.replace(/\D/g, "").length;
    if (
      /[\r\n]/.test(inquiry.phone) ||
      !phonePattern.test(inquiry.phone) ||
      digitCount < 7 ||
      digitCount > 15
    ) {
      throw new ApiError(400, "Enter a valid phone number.");
    }

    if (!allowedHiringRequirements.has(inquiry.hiringRequirement)) {
      throw new ApiError(400, "Select a valid hiring requirement.");
    }
  }

  return inquiry;
};
