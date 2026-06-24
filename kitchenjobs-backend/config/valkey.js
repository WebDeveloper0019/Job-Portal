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
    retryStrategy: () => null,
  });

  valkeyClient.on("ready", () => {
    valkeyReady = true;
    console.log("Valkey connected successfully");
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

  await valkeyClient.quit();
  valkeyClient = null;
  valkeyReady = false;
};
