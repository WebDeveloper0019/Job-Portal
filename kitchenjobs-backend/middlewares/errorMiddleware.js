import { recordOperationalIncident } from "../utils/operationalIncidents.js";

export const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code;
  let message = err.message;
  let fieldErrors = err.fieldErrors;

  if (err?.name === "MulterError") {
    statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    code = err.code || "UPLOAD_FAILED";
    message = err.code === "LIMIT_FILE_SIZE"
      ? "This file is larger than the allowed upload limit."
      : "The selected file could not be uploaded. Please choose it again.";
  } else if (err?.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_FAILED";
    fieldErrors = Object.fromEntries(
      Object.entries(err.errors || {}).map(([field, error]) => [
        field,
        error.message,
      ])
    );
    message = "Please review the highlighted fields and try again.";
  } else if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    statusCode = 409;
    code = "DUPLICATE_VALUE";
    message = field
      ? `An account or record already uses this ${field}.`
      : "This information is already in use.";
    fieldErrors = field ? { [field]: message } : undefined;
  } else if (err?.name === "CastError") {
    statusCode = 400;
    code = "INVALID_REFERENCE";
    message = "The requested item could not be identified. Please check the link and try again.";
  } else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    code = "INVALID_REQUEST_BODY";
    message = "Some submitted information could not be read. Please refresh and try again.";
  }

  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(
      JSON.stringify({
        level: "error",
        event: "request_error",
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl?.split("?")[0],
        statusCode,
        code,
        message: err.message,
        stack: err.stack,
      })
    );
    setImmediate(() => {
      recordOperationalIncident({ error: err, req, statusCode, code }).catch((incidentError) => {
        console.error("Operational incident persistence failed:", incidentError?.message || incidentError);
      });
    });
  }

  const retryAfter = Number(err.retryAfter);
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    res.setHeader("Retry-After", String(Math.min(Math.ceil(retryAfter), 3600)));
  }

  res.status(statusCode).json({
    success: false,
    message:
      isServerError && process.env.NODE_ENV === "production"
        ? "Something went wrong on our side. Please try again shortly."
        : message || "Something went wrong. Please try again.",
    ...(code && { code }),
    ...(req.requestId && { requestId: req.requestId }),
    ...(fieldErrors && { fieldErrors }),
    ...(err.details && !isServerError && { details: err.details }),
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};
