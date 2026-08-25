export const SERVER_AUTH_RETRY_DELAYS_MS = [250, 750, 1500];

export const isTemporaryServerAuthStatus = (status) =>
  status === 0 || status === 429 || status >= 500;

export const getServerAuthRetryDelay = (attempt) =>
  SERVER_AUTH_RETRY_DELAYS_MS[attempt] ?? null;
