import mongoose from "mongoose";
import slugify from "slugify";
import MasterData from "../models/MasterData.js";
import ApiError from "./ApiError.js";

const cleanText = (value, maxLength) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);

const titleContactPattern =
  /(?:https?:\/\/|www\.|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?91[\s-]?)?[6-9]\d{9})/i;
const promotionalTitlePattern =
  /(?:\bcall\s+now\b|\bwhats?app\b|\bapply\s+now\b|\burgent\s+hiring\b|!{2,})/i;

const roleOpportunityTypes = (role) => {
  const configured = role?.metadata?.opportunityTypes;
  if (Array.isArray(configured) && configured.length) {
    return configured.map((value) => String(value).toLowerCase());
  }
  return [];
};

export const getCanonicalRoleKey = (role) =>
  slugify(role?.metadata?.roleKey || role?.name || "role", {
    lower: true,
    strict: true,
    trim: true,
  });

export const normalizeOpportunityTitle = async ({
  title,
  canonicalRoleId,
  titleMode,
  customTitle,
  jobType,
  allowEmpty = false,
  allowDisplayVariation = false,
}) => {
  const normalizedTitle = cleanText(customTitle || title, 140);
  if (!normalizedTitle) {
    if (allowEmpty) {
      return {
        title: "",
        canonicalRoleId: undefined,
        canonicalRoleKey: "",
        canonicalRoleName: "",
        titleMode: "custom",
        customTitle: "",
      };
    }
    throw new ApiError(400, "Job title is required.", {
      fieldErrors: { title: "Job title is required." },
    });
  }

  let role = null;
  if (canonicalRoleId && titleMode !== "custom") {
    if (!mongoose.Types.ObjectId.isValid(canonicalRoleId)) {
      throw new ApiError(400, "Choose a valid suggested job title.", {
        fieldErrors: { title: "Choose the title again or use a custom title." },
      });
    }
    role = await MasterData.findOne({
      _id: canonicalRoleId,
      type: "job_role",
      active: true,
    }).lean();
    if (!role) {
      throw new ApiError(400, "The selected job title is no longer available.", {
        fieldErrors: { title: "Choose another suggested title or add a custom title." },
      });
    }
  } else if (titleMode !== "custom") {
    role = await MasterData.findOne({
      type: "job_role",
      active: true,
      normalizedName: normalizedTitle.toLowerCase(),
    }).lean();
  }

  if (role) {
    const supportedTypes = roleOpportunityTypes(role);
    const opportunityType = jobType === "internship" ? "internship" : "job";
    if (supportedTypes.length && !supportedTypes.includes(opportunityType)) {
      throw new ApiError(400, `This title is not available for ${opportunityType} posts.`, {
        fieldErrors: { title: `Choose a title intended for a ${opportunityType}.` },
      });
    }

    const allowedRoleTitles = [role.name, ...(role.metadata?.aliases || [])]
      .map((value) => cleanText(value, 140).toLowerCase())
      .filter(Boolean);
    if (
      !allowDisplayVariation &&
      titleMode !== "custom" &&
      !allowedRoleTitles.includes(normalizedTitle.toLowerCase())
    ) {
      throw new ApiError(400, "The display title does not match the selected role.", {
        fieldErrors: {
          title: "Choose the suggested title again or add this wording as a custom title.",
        },
      });
    }

    return {
      title: normalizedTitle,
      canonicalRoleId: role._id,
      canonicalRoleKey: getCanonicalRoleKey(role),
      canonicalRoleName: role.name,
      titleMode: titleMode === "custom" ? "custom" : "catalog",
      customTitle: titleMode === "custom" ? normalizedTitle : "",
    };
  }

  if (normalizedTitle.length < 2 || !/[A-Za-z\p{L}]/u.test(normalizedTitle)) {
    throw new ApiError(400, "Enter a meaningful job title.", {
      fieldErrors: { title: "Use at least 2 characters and include a role name." },
    });
  }
  if (titleContactPattern.test(normalizedTitle)) {
    throw new ApiError(400, "Do not include contact details or links in the job title.", {
      fieldErrors: { title: "Remove the phone number, email address or link." },
    });
  }
  if (promotionalTitlePattern.test(normalizedTitle)) {
    throw new ApiError(400, "Use the role name only, without promotional wording.", {
      fieldErrors: { title: "Remove urgent, call-now or excessive punctuation text." },
    });
  }

  return {
    title: normalizedTitle,
    canonicalRoleId: undefined,
    canonicalRoleKey: "",
    canonicalRoleName: "",
    titleMode: "custom",
    customTitle: normalizedTitle,
  };
};

export const validatePublishableJob = (jobData = {}) => {
  const errors = {};
  const title = cleanText(jobData.title, 140);
  const description = cleanText(jobData.description, 5000);
  const workMode = jobData.workMode || "onsite";

  if (!title) errors.title = "Job title is required.";
  if (description.length < 40) {
    errors.description = "Add a clear description of at least 40 characters.";
  }
  if (workMode !== "remote" && !cleanText(jobData.location?.city, 80)) {
    errors.city = "City is required for on-site and hybrid opportunities.";
  }
  if (Number(jobData.openings || 0) < 1) errors.openings = "Openings must be at least 1.";

  const salaryMin = Number(jobData.salary?.min);
  const salaryMax = Number(jobData.salary?.max);
  if (
    Number.isFinite(salaryMin) &&
    Number.isFinite(salaryMax) &&
    salaryMax < salaryMin
  ) {
    errors.salaryMax = "Maximum salary must be greater than or equal to minimum salary.";
  }

  const experienceMin = Number(jobData.experience?.min);
  const experienceMax = Number(jobData.experience?.max);
  if (
    Number.isFinite(experienceMin) &&
    Number.isFinite(experienceMax) &&
    experienceMax < experienceMin
  ) {
    errors.experienceMax = "Maximum experience must be greater than or equal to minimum experience.";
  }

  if (jobData.jobType === "internship") {
    const duration = Number(jobData.internshipDetails?.durationMonths);
    if (!Number.isInteger(duration) || duration < 1 || duration > 24) {
      errors.durationMonths = "Internship duration must be between 1 and 24 months.";
    }
    const deadline = jobData.internshipDetails?.applicationDeadline;
    if (deadline) {
      const parsedDeadline = new Date(deadline);
      if (!Number.isFinite(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
        errors.applicationDeadline = "Application deadline must be in the future.";
      }
    }
  } else if (jobData.internshipDetails) {
    errors.jobType = "Internship details cannot be added to a normal job.";
  }

  if (Object.keys(errors).length) {
    throw new ApiError(400, "Correct the highlighted job details before submitting.", {
      code: "JOB_VALIDATION_FAILED",
      fieldErrors: errors,
    });
  }
};
