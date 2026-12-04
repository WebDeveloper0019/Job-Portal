const friendlyMessagesByCode = {
  AUTH_REQUIRED: "Please sign in to continue.",
  SESSION_EXPIRED: "Your session has expired. Please sign in again.",
  SESSION_INVALID: "We could not verify your session. Please sign in again.",
  SESSION_REVOKED: "Your session is no longer active. Please sign in again.",
  SESSION_ACCOUNT_NOT_FOUND:
    "This session is no longer linked to an account. Please sign in again.",
  ACCOUNT_BLOCKED:
    "Your account is temporarily restricted. Please contact KitchenJobs support.",
  ACCOUNT_UNAVAILABLE:
    "This account is no longer available. Please contact KitchenJobs support.",
  ACCOUNT_NOT_FOUND: "No active account was found with these details.",
  GOOGLE_ACCOUNT_NOT_FOUND:
    "No account is linked to this Google email. Create an account first.",
  ACCESS_DENIED: "You do not have access to this page.",
  ADMIN_AUTH_REQUIRED: "Please sign in to the admin panel.",
  ADMIN_ACCESS_DENIED: "This account does not have admin access.",
  ADMIN_LOGIN_INVALID: "The admin email or password is incorrect.",
  ADMIN_SESSION_EXPIRED: "Your admin session has expired. Please sign in again.",
  ADMIN_SESSION_ABSOLUTE_EXPIRED: "Your admin work session has ended. Please sign in again.",
  ADMIN_SESSION_INVALID: "We could not verify your admin session. Please sign in again.",
  ADMIN_SESSION_REVOKED: "Your admin session is no longer active. Please sign in again.",
  ADMIN_ACCOUNT_UNAVAILABLE: "This admin account is not active.",
  ADMIN_PHONE_REQUIRED:
    "A verified admin mobile number is required before signing in.",
  SECURITY_TOKEN_INVALID:
    "Your security session has expired. Refresh the page and try again.",
  CANDIDATE_AI_CONSENT_REQUIRED:
    "Review and accept the current AI processing notice in Candidate Settings.",
  CANDIDATE_AI_POLICY_VERSION_MISMATCH:
    "The AI processing notice changed. Reload Candidate Settings and review it again.",
  CANDIDATE_AI_MONTHLY_LIMIT_REACHED:
    "You have used all AI requests included in this billing period.",
  CANDIDATE_AI_BUSY:
    "AI is busy right now. Please wait briefly and try again.",
  CANDIDATE_AI_TIMEOUT:
    "AI took too long to respond. Please try again.",
  CANDIDATE_AI_CONTENT_BLOCKED:
    "AI could not safely process that content. Remove sensitive or unsafe details and try again.",
  CANDIDATE_AI_BILLING_UNAVAILABLE:
    "AI tools are temporarily unavailable. KitchenJobs has been notified.",
  CANDIDATE_AI_CONFIGURATION_ERROR:
    "AI tools are temporarily unavailable. KitchenJobs has been notified.",
  CANDIDATE_AI_PROVIDER_UNAVAILABLE:
    "AI tools are temporarily unavailable. Please try again shortly.",
  VALIDATION_FAILED: "Please review the highlighted fields and try again.",
  DUPLICATE_VALUE: "This information is already in use.",
  INVALID_REFERENCE:
    "The requested item could not be identified. Please check the link and try again.",
};

const technicalMessageReplacements = [
  [
    /unauthorized\.\s*user not found or inactive/i,
    "Your session is no longer active. Please sign in again.",
  ],
  [
    /unauthorized\.\s*(invalid or expired token|token missing)/i,
    "Your session has expired. Please sign in again.",
  ],
  [
    /invalid or missing csrf token/i,
    "Your security session has expired. Refresh the page and try again.",
  ],
  [
    /failed to fetch|fetch failed|networkerror|network request failed/i,
    "We could not connect to KitchenJobs. Check your connection and try again.",
  ],
  [
    /internal server error/i,
    "Something went wrong on our side. Please try again shortly.",
  ],
];

export const getUserSafeErrorMessage = (
  errorOrMessage,
  fallback = "Something went wrong. Please try again."
) => {
  const friendlyMessage = getFriendlyErrorMessage(errorOrMessage, fallback);

  if (
    /fetch failed|failed to fetch|networkerror|network request failed/i.test(
      friendlyMessage
    )
  ) {
    return "We could not connect to KitchenJobs. Check your connection and try again.";
  }

  if (/aborterror|aborted|timeout|timed out/i.test(friendlyMessage)) {
    return "KitchenJobs is taking longer than expected. Please try again.";
  }

  if (/unexpected token|json|syntaxerror/i.test(friendlyMessage)) {
    return "We received an unexpected response. Please try again shortly.";
  }

  if (/internal server error|500/i.test(friendlyMessage)) {
    return "Something went wrong on our side. Please try again shortly.";
  }

  return friendlyMessage;
};

export const getFriendlyErrorMessage = (
  errorOrPayload,
  fallback = "Something went wrong. Please try again."
) => {
  const code = errorOrPayload?.code;
  if (code && friendlyMessagesByCode[code]) {
    return friendlyMessagesByCode[code];
  }

  const rawMessage =
    typeof errorOrPayload === "string"
      ? errorOrPayload
      : errorOrPayload?.message;

  if (!rawMessage) return fallback;

  const replacement = technicalMessageReplacements.find(([pattern]) =>
    pattern.test(rawMessage)
  );

  return replacement?.[1] || rawMessage;
};

export const getFieldErrors = (payload) =>
  payload?.fieldErrors && typeof payload.fieldErrors === "object"
    ? payload.fieldErrors
    : {};

export const readApiJson = async (
  response,
  fallback = "Something went wrong. Please try again."
) => {
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    const error = new Error(getFriendlyErrorMessage(payload, fallback));
    error.code = payload.code;
    error.fieldErrors = getFieldErrors(payload);
    error.details = payload.details;
    error.status = response.status;
    throw error;
  }

  return payload;
};
