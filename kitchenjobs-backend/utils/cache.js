import { getValkeyClient, isValkeyReady } from "../config/valkey.js";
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
  if (!isValkeyReady()) return null;

  const value = await getValkeyClient().get(key);
  return value ? safeJsonParse(value) : null;
};

export const setCache = async (key, value, ttlSeconds = 60) => {
  if (!isValkeyReady()) return false;

  await getValkeyClient().set(key, JSON.stringify(value), "EX", ttlSeconds);
  return true;
};

export const deleteCache = async (...keys) => {
  if (!isValkeyReady() || keys.length === 0) return false;

  await getValkeyClient().del(keys);
  return true;
};

export const deleteCacheByPattern = async (pattern) => {
  if (!isValkeyReady() || !pattern) return false;

  const valkey = getValkeyClient();
  let cursor = "0";

  do {
    const [nextCursor, keys] = await valkey.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      100
    );
    cursor = nextCursor;
    if (keys.length) await valkey.del(...keys);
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
  if (!isValkeyReady()) return "1";

  const valkey = getValkeyClient();
  const key = `cache-version:${namespace}`;
  const version = await valkey.get(key);

  if (version) return version;

  await valkey.set(key, "1", "NX");
  return (await valkey.get(key)) || "1";
};

export const bumpCacheVersion = async (namespace) => {
  if (!isValkeyReady()) return false;

  await getValkeyClient().incr(`cache-version:${namespace}`);
  return true;
};

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const releaseLock = async (valkey, lockKey, token) => {
  await valkey.eval(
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
    if (!isValkeyReady()) {
      return {
        value: await loader(),
        cacheStatus: "BYPASS",
      };
    }

    const valkey = getValkeyClient();
    const lockKey = `${key}:lock`;
    const token = crypto.randomUUID();
    const acquired = await valkey.set(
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
        await releaseLock(valkey, lockKey, token).catch(() => {});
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
