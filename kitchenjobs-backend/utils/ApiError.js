class ApiError extends Error {
  constructor(statusCode, message, { code, fieldErrors, details, retryAfter } = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
    this.retryAfter = retryAfter;
    this.name = "ApiError";
  }
}

export default ApiError;
