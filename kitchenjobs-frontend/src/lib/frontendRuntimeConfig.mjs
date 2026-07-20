const localBackendHosts = new Set(["localhost", "127.0.0.1", "::1"]);

const parseBoolean = (value) =>
  ["1", "true", "yes"].includes(String(value || "").trim().toLowerCase());

export const getFrontendTrustProxyHops = (env = process.env) => {
  const rawValue = String(env.FRONTEND_TRUST_PROXY_HOPS ?? "0").trim();
  const value = Number(rawValue);

  if (!Number.isInteger(value) || value < 0 || value > 10) {
    throw new Error("FRONTEND_TRUST_PROXY_HOPS must be an integer from 0 to 10.");
  }

  return value;
};

export const assertFrontendRuntimeConfiguration = ({
  env = process.env,
  production = env.NODE_ENV === "production",
} = {}) => {
  getFrontendTrustProxyHops(env);

  if (!production) return;

  const backendValue = String(env.BACKEND_API_URL || "").trim();
  if (!backendValue) {
    throw new Error("BACKEND_API_URL must be configured in production.");
  }

  let backendUrl;
  try {
    backendUrl = new URL(backendValue);
  } catch {
    throw new Error("BACKEND_API_URL must be a valid absolute URL.");
  }

  const allowInsecureBackend = parseBoolean(env.ALLOW_INSECURE_BACKEND_URL);
  if (
    backendUrl.protocol !== "https:" &&
    !localBackendHosts.has(backendUrl.hostname) &&
    !allowInsecureBackend
  ) {
    throw new Error(
      "BACKEND_API_URL must use HTTPS in production. Set ALLOW_INSECURE_BACKEND_URL=true only for an explicitly controlled staging network."
    );
  }

  const proxySecret = String(env.PROXY_SHARED_SECRET || "");
  if (proxySecret.length < 32) {
    throw new Error("PROXY_SHARED_SECRET must contain at least 32 characters in production.");
  }
};
