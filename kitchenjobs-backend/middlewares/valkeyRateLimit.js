import rateLimit from "express-rate-limit";
import { getValkeyClient, isValkeyReady } from "../config/valkey.js";
import { getVerifiedRequestIp } from "./verifiedProxyIp.js";

const getClientIp = (req) => getVerifiedRequestIp(req);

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
    if (!isValkeyReady()) {
      if (requireDistributed && process.env.NODE_ENV === "production") {
        res.setHeader("Retry-After", "30");
        return res.status(503).json({
          success: false,
          code: "RATE_LIMIT_SERVICE_UNAVAILABLE",
          message: "This protected service is temporarily unavailable. Please retry shortly.",
        });
      }
      return memoryLimiter(req, res, next);
    }

    try {
      const valkey = getValkeyClient();
      const key = `${keyPrefix}:${keyGenerator(req)}`;
      const ttlSeconds = Math.ceil(windowMs / 1000);
      const count = await valkey.incr(key);

      if (count === 1) {
        await valkey.expire(key, ttlSeconds);
      }

      const ttl = await valkey.ttl(key);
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
    } catch {
      if (requireDistributed && process.env.NODE_ENV === "production") {
        res.setHeader("Retry-After", "30");
        return res.status(503).json({
          success: false,
          code: "RATE_LIMIT_SERVICE_UNAVAILABLE",
          message: "This protected service is temporarily unavailable. Please retry shortly.",
        });
      }
      return memoryLimiter(req, res, next);
    }
  };
};
