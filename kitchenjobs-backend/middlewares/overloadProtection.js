const positiveInteger = (value, fallback) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const DEFAULT_MAX_CONCURRENT_REQUESTS = 200;
const CRITICAL_PATHS = new Set([
  "/api/v1/recruiter/billing/ccavenue/return",
  "/api/v1/candidate/billing/ccavenue/return",
  "/api/v1/webhooks/msg91/whatsapp",
]);

export const createOverloadProtection = ({
  maxConcurrentRequests = positiveInteger(
    process.env.MAX_CONCURRENT_REQUESTS,
    DEFAULT_MAX_CONCURRENT_REQUESTS
  ),
  exempt = (req) =>
    req.path.startsWith("/health/") || CRITICAL_PATHS.has(req.path),
} = {}) => {
  let activeRequests = 0;
  let rejectedRequests = 0;

  const middleware = (req, res, next) => {
    if (exempt(req)) return next();

    if (activeRequests >= maxConcurrentRequests) {
      rejectedRequests += 1;
      res.setHeader("Retry-After", "1");
      return res.status(503).json({
        success: false,
        code: "SERVER_BUSY",
        message: "KitchenJobs is handling unusually high traffic. Please retry shortly.",
        ...(req.requestId && { requestId: req.requestId }),
      });
    }

    activeRequests += 1;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      activeRequests = Math.max(activeRequests - 1, 0);
    };
    res.once("finish", release);
    res.once("close", release);
    return next();
  };

  middleware.getStats = () => ({
    activeRequests,
    maxConcurrentRequests,
    rejectedRequests,
    overloaded: activeRequests >= maxConcurrentRequests,
  });

  return middleware;
};

export const overloadProtection = createOverloadProtection();
export const getOverloadStats = () => overloadProtection.getStats();
