import { getRedisClient, isRedisReady } from "../config/redis.js";

const safeJsonParse = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const getCache = async (key) => {
  if (!isRedisReady()) return null;

  const value = await getRedisClient().get(key);
  return value ? safeJsonParse(value) : null;
};

export const setCache = async (key, value, ttlSeconds = 60) => {
  if (!isRedisReady()) return false;

  await getRedisClient().set(key, JSON.stringify(value), "EX", ttlSeconds);
  return true;
};

export const deleteCache = async (...keys) => {
  if (!isRedisReady() || keys.length === 0) return false;

  await getRedisClient().del(keys);
  return true;
};

export const deleteCacheByPattern = async (pattern) => {
  if (!isRedisReady() || !pattern) return false;

  const redis = getRedisClient();
  let cursor = "0";

  do {
    const [nextCursor, keys] = await redis.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      100
    );
    cursor = nextCursor;
    if (keys.length) await redis.del(...keys);
  } while (cursor !== "0");

  return true;
};

export const buildCacheKey = (namespace, payload = {}) => {
  const searchParams = new URLSearchParams();

  Object.keys(payload)
    .sort()
    .forEach((key) => {
      const value = payload[key];
      if (value !== undefined && value !== null && value !== "") {
        searchParams.set(key, String(value));
      }
    });

  const suffix = searchParams.toString();
  return suffix ? `${namespace}:${suffix}` : namespace;
};
