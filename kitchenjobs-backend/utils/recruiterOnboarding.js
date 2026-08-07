const clean = (value) => String(value || "").trim();

const allowedBusinessTypes = new Set([
  "hotel",
  "restaurant",
  "cloud_kitchen",
  "cafe_bakery",
  "catering",
  "hospitality_group",
  "recruitment_agency",
  "other",
]);

export const getRequiredRecruiterProfileErrors = (recruiter = {}) => {
  const contact = recruiter.contactPerson || {};
  const address = recruiter.address || {};
  const errors = {};

  if (!clean(recruiter.companyName)) errors.companyName = "Company display name is required.";
  if (!allowedBusinessTypes.has(clean(recruiter.businessType))) {
    errors.businessType = "Choose a business category.";
  }
  if (!clean(recruiter.description)) errors.description = "Company description is required.";
  if (!clean(contact.name)) errors["contactPerson.name"] = "Contact name is required.";
  if (!clean(contact.designation)) {
    errors["contactPerson.designation"] = "Recruiter designation is required.";
  }
  if (!clean(address.line1)) errors["address.line1"] = "Complete business address is required.";
  if (!clean(address.city)) errors["address.city"] = "Hiring city is required.";
  if (!clean(address.state)) errors["address.state"] = "State is required.";
  if (!clean(address.country)) errors["address.country"] = "Country is required.";
  if (!clean(address.pincode)) errors["address.pincode"] = "Pincode is required.";

  return errors;
};

export const getRecruiterOnboardingStatus = (recruiter = {}) => {
  const hiringModeSelected = recruiter.onboarding?.hiringModeSelected === true;
  const verificationStatus = clean(recruiter.verification?.status) || "not_started";
  const verificationSubmitted = ["pending", "verified"].includes(verificationStatus);
  const requiredProfileCompleted =
    Object.keys(getRequiredRecruiterProfileErrors(recruiter)).length === 0;
  const completed = hiringModeSelected && verificationSubmitted && requiredProfileCompleted;

  return {
    hiringModeSelected,
    verificationSubmitted,
    requiredProfileCompleted,
    completed,
    completedAt: completed ? recruiter.onboarding?.completedAt || null : null,
    nextStep: !hiringModeSelected
      ? "hiring_mode"
      : !verificationSubmitted
      ? "verification"
      : !requiredProfileCompleted
        ? "profile"
        : "complete",
  };
};

export const syncRecruiterOnboardingStatus = (recruiter, now = new Date()) => {
  const status = getRecruiterOnboardingStatus(recruiter);
  const previous = recruiter.onboarding || {};
  const completedAt = status.completed ? previous.completedAt || now : undefined;
  const previousCompletedAt = previous.completedAt
    ? new Date(previous.completedAt).getTime()
    : null;
  const nextCompletedAt = completedAt ? new Date(completedAt).getTime() : null;
  const changed =
    Boolean(previous.hiringModeSelected) !== status.hiringModeSelected ||
    Boolean(previous.verificationSubmitted) !== status.verificationSubmitted ||
    Boolean(previous.requiredProfileCompleted) !== status.requiredProfileCompleted ||
    previousCompletedAt !== nextCompletedAt;

  if (changed) {
    recruiter.onboarding = {
      hiringModeSelected: status.hiringModeSelected,
      verificationSubmitted: status.verificationSubmitted,
      requiredProfileCompleted: status.requiredProfileCompleted,
      completedAt,
    };
  }

  return {
    ...status,
    completedAt: completedAt || null,
    changed,
  };
};
