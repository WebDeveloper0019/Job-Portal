const DEFAULT_REFRESH_SKEW_SECONDS = 60;

const decodePayload = (token) => {
  const [, payload] = String(token || "").split(".");
  if (!payload) return null;
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return JSON.parse(atob(padded));
};

export const accessTokenNeedsRefresh = (
  token,
  nowSeconds = Math.floor(Date.now() / 1000),
  skewSeconds = DEFAULT_REFRESH_SKEW_SECONDS
) => {
  if (!token) return true;
  try {
    const expiresAt = Number(decodePayload(token)?.exp || 0);
    return !expiresAt || expiresAt <= nowSeconds + skewSeconds;
  } catch {
    return true;
  }
};
