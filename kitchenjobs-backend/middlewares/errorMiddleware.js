export const errorMiddleware = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isServerError = statusCode >= 500;

  res.status(statusCode).json({
    success: false,
    message:
      isServerError && process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};
