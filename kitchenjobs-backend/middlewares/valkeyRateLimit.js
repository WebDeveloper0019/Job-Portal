import rateLimit from "express-rate-limit";
import { getValkeyClient, isValkeyReady } from "../config/valkey.js";

const getClientIp = (req) =>
  req.ip ||
  req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
  req.socket?.remoteAddress ||
  "unknown";

export const valkeyRateLimit = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  keyPrefix = "rate-limit",
  message = "Too many requests, please try again later.",
  keyGenerator = getClientIp,
} = {}) => {
  const memoryLimiter = rateLimit({
    windowMs,
    max,
    message,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({
        success: false,
        message,
      }),
  });

  return async (req, res, next) => {
    if (!isValkeyReady()) {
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
      return memoryLimiter(req, res, next);
    }
  };
};
