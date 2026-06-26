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
  ACCESS_DENIED: "You do not have access to this page.",
  SECURITY_TOKEN_INVALID:
    "Your security session has expired. Refresh the page and try again.",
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
    /failed to fetch|networkerror|network request failed/i,
    "We could not connect to KitchenJobs. Check your connection and try again.",
  ],
  [
    /internal server error/i,
    "Something went wrong on our side. Please try again shortly.",
  ],
];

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
    error.status = response.status;
    throw error;
  }

  return payload;
};
