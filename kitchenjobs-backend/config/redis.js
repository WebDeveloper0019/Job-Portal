import Redis from "ioredis";

let redisClient = null;
let redisReady = false;

export const getRedisClient = () => redisClient;
export const isRedisReady = () => Boolean(redisClient && redisReady);

export const connectRedis = async () => {
  const redisUrl = process.env.REDIS_URL?.trim();

  if (!redisUrl) {
    console.log("Redis disabled: REDIS_URL is not configured");
    return null;
  }

  if (redisClient) return redisClient;

  redisClient = new Redis(redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS || 5000),
    keyPrefix: process.env.REDIS_KEY_PREFIX || "kitchenjobs:",
    retryStrategy: () => null,
  });

  redisClient.on("ready", () => {
    redisReady = true;
    console.log("Redis connected successfully");
  });

  redisClient.on("error", (error) => {
    redisReady = false;
    console.error("Redis error:", error.message || "Connection unavailable");
  });

  redisClient.on("end", () => {
    redisReady = false;
  });

  try {
    await redisClient.connect();
    return redisClient;
  } catch (error) {
    redisReady = false;
    console.error("Redis connection failed:", error.message || "Connection unavailable");
    redisClient.disconnect();
    redisClient = null;
    return null;
  }
};

export const closeRedis = async () => {
  if (!redisClient) return;

  await redisClient.quit();
  redisClient = null;
  redisReady = false;
};
