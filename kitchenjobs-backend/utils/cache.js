import { getRedisClient, isRedisReady } from "../config/redis.js";
import crypto from "crypto";

const inFlightRequests = new Map();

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

export const getCacheVersion = async (namespace) => {
  if (!isRedisReady()) return "1";

  const redis = getRedisClient();
  const key = `cache-version:${namespace}`;
  const version = await redis.get(key);

  if (version) return version;

  await redis.set(key, "1", "NX");
  return (await redis.get(key)) || "1";
};

export const bumpCacheVersion = async (namespace) => {
  if (!isRedisReady()) return false;

  await getRedisClient().incr(`cache-version:${namespace}`);
  return true;
};

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const releaseLock = async (redis, lockKey, token) => {
  await redis.eval(
    `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      end
      return 0
    `,
    1,
    lockKey,
    token
  );
};

export const getOrSetCache = async (
  key,
  loader,
  {
    ttlSeconds = 60,
    lockSeconds = 8,
    waitAttempts = 5,
    waitMilliseconds = 60,
  } = {}
) => {
  const cached = await getCache(key);
  if (cached) return { value: cached, cacheStatus: "HIT" };

  if (inFlightRequests.has(key)) {
    const result = await inFlightRequests.get(key);
    return {
      value: result.value,
      cacheStatus: "COALESCED",
    };
  }

  const requestPromise = (async () => {
    if (!isRedisReady()) {
      return {
        value: await loader(),
        cacheStatus: "BYPASS",
      };
    }

    const redis = getRedisClient();
    const lockKey = `${key}:lock`;
    const token = crypto.randomUUID();
    const acquired = await redis.set(
      lockKey,
      token,
      "EX",
      lockSeconds,
      "NX"
    );

    if (!acquired) {
      for (let attempt = 0; attempt < waitAttempts; attempt += 1) {
        await sleep(waitMilliseconds * (attempt + 1));
        const populated = await getCache(key);
        if (populated) {
          return {
            value: populated,
            cacheStatus: "COALESCED",
          };
        }
      }
    }

    try {
      const value = await loader();
      await setCache(key, value, ttlSeconds);
      return {
        value,
        cacheStatus: "MISS",
      };
    } finally {
      if (acquired) {
        await releaseLock(redis, lockKey, token).catch(() => {});
      }
    }
  })();

  inFlightRequests.set(key, requestPromise);

  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(key);
  }
};
