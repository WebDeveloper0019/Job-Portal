import RedisProtocolClient from "ioredis";

let valkeyClient = null;
let valkeyReady = false;

export const getValkeyClient = () => valkeyClient;
export const isValkeyReady = () => Boolean(valkeyClient && valkeyReady);

export const connectValkey = async () => {
  const valkeyUrl = process.env.VALKEY_URL?.trim();

  if (!valkeyUrl) {
    console.log("Valkey disabled: VALKEY_URL is not configured");
    return null;
  }

  if (valkeyClient) return valkeyClient;

  valkeyClient = new RedisProtocolClient(valkeyUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    connectTimeout: Number(process.env.VALKEY_CONNECT_TIMEOUT_MS || 5000),
    keyPrefix: process.env.VALKEY_KEY_PREFIX || "kitchenjobs:",
    retryStrategy: (times) => Math.min(times * 500, 10_000),
  });

  valkeyClient.on("ready", () => {
    valkeyReady = true;
  });

  valkeyClient.on("error", (error) => {
    valkeyReady = false;
    console.error("Valkey error:", error.message || "Connection unavailable");
  });

  valkeyClient.on("end", () => {
    valkeyReady = false;
  });

  try {
    await valkeyClient.connect();
    const probeKey = `health:write:${Date.now()}:${Math.random().toString(16).slice(2)}`;
    await valkeyClient.set(probeKey, "1", "EX", 10);
    await valkeyClient.del(probeKey);
    valkeyReady = true;
    console.log("Valkey connected and writable");
    return valkeyClient;
  } catch (error) {
    valkeyReady = false;
    console.error(
      "Valkey connection failed:",
      error.message || "Connection unavailable"
    );
    valkeyClient.disconnect();
    valkeyClient = null;
    return null;
  }
};

export const closeValkey = async () => {
  if (!valkeyClient) return;

  const client = valkeyClient;
  valkeyClient = null;
  valkeyReady = false;

  if (client.status === "ready" || client.status === "connect") {
    await client.quit();
  } else {
    client.disconnect();
  }
};
