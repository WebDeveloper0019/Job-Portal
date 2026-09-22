import rateLimit from "express-rate-limit";
import { getValkeyClient, isValkeyReady } from "../config/valkey.js";
import { getVerifiedRequestIp } from "./verifiedProxyIp.js";

const getClientIp = (req) => getVerifiedRequestIp(req);
const valkeyOperationTimeoutMs = Math.max(
  100,
  Number(process.env.VALKEY_RATE_LIMIT_TIMEOUT_MS || 750)
);
const valkeyCircuitResetMs = Math.max(
  1000,
  Number(process.env.VALKEY_RATE_LIMIT_CIRCUIT_RESET_MS || 5000)
);
let valkeyCircuitOpenUntil = 0;

const rateLimitScript = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("TTL", KEYS[1])
return { count, ttl }
`;

export const withValkeyDeadline = (operation, timeoutMs = valkeyOperationTimeoutMs) => {
  let timeoutId;
  const deadline = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const error = new Error("Valkey rate-limit operation timed out.");
      error.code = "VALKEY_OPERATION_TIMEOUT";
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([Promise.resolve(operation), deadline]).finally(() => {
    clearTimeout(timeoutId);
  });
};

const distributedServiceUnavailable = (res) => {
  res.setHeader("Retry-After", "5");
  return res.status(503).json({
    success: false,
    code: "RATE_LIMIT_SERVICE_UNAVAILABLE",
    message: "This protected service is temporarily unavailable. Please retry shortly.",
  });
};

export const valkeyRateLimit = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  keyPrefix = "rate-limit",
  message = "Too many requests, please try again later.",
  keyGenerator = getClientIp,
  requireDistributed = false,
} = {}) => {
  const memoryLimiter = rateLimit({
    windowMs,
    max,
    message,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => String(keyGenerator(req)),
    handler: (req, res) =>
      res.status(429).json({
        success: false,
        message,
      }),
  });

  return async (req, res, next) => {
    const circuitOpen = Date.now() < valkeyCircuitOpenUntil;
    if (!isValkeyReady() || circuitOpen) {
      if (requireDistributed && process.env.NODE_ENV === "production") {
        return distributedServiceUnavailable(res);
      }
      return memoryLimiter(req, res, next);
    }

    try {
      const valkey = getValkeyClient();
      const key = `${keyPrefix}:${keyGenerator(req)}`;
      const ttlSeconds = Math.ceil(windowMs / 1000);
      const [rawCount, rawTtl] = await withValkeyDeadline(
        valkey.eval(rateLimitScript, 1, key, ttlSeconds)
      );
      const count = Number(rawCount);
      const ttl = Number(rawTtl);
      const remaining = Math.max(max - count, 0);

      res.setHeader("RateLimit-Limit", max);
      res.setHeader("RateLimit-Remaining", remaining);
      res.setHeader("RateLimit-Reset", Math.max(ttl, 0));

      if (count > max) {
        return res.status(429).json({
          success: false,
          message,
        });
      }

      return next();
    } catch (error) {
      valkeyCircuitOpenUntil = Date.now() + valkeyCircuitResetMs;
      console.error("Valkey rate limiter unavailable:", error?.message || "Operation failed");
      if (requireDistributed && process.env.NODE_ENV === "production") {
        return distributedServiceUnavailable(res);
      }
      return memoryLimiter(req, res, next);
    }
  };
};
