class ApiError extends Error {
  constructor(statusCode, message, { code, fieldErrors, details } = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.details = details;
    this.name = "ApiError";
  }
}

export default ApiError;
