export const notFoundMiddleware = (req, res, next) => {
  res.status(404).json({
    success: false,
    code: "API_ROUTE_NOT_FOUND",
    message: "The requested service could not be found.",
  });
};
