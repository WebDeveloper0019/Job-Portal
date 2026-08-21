const STORAGE_PREFIX = "kitchenjobs:google-auth:";
const ATTEMPT_MAX_AGE_MS = 10 * 60 * 1000;

const createState = () => {
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();

  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
};

export const getGoogleRedirectUri = () =>
  `${window.location.origin}/auth/google/callback`;

export const subscribeToGoogleAuthReturn = (
  onReturn,
  browserWindow = window,
  browserDocument = document
) => {
  const handleReturn = () => onReturn();
  const handleVisibilityChange = () => {
    if (browserDocument.visibilityState === "visible") onReturn();
  };

  browserWindow.addEventListener("pageshow", handleReturn);
  browserWindow.addEventListener("popstate", handleReturn);
  browserDocument.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    browserWindow.removeEventListener("pageshow", handleReturn);
    browserWindow.removeEventListener("popstate", handleReturn);
    browserDocument.removeEventListener("visibilitychange", handleVisibilityChange);
  };
};

export const createGoogleAuthAttempt = (details) => {
  const state = createState();
  sessionStorage.setItem(
    `${STORAGE_PREFIX}${state}`,
    JSON.stringify({ ...details, createdAt: Date.now() })
  );
  return state;
};

export const readGoogleAuthAttempt = (state) => {
  if (!state) return null;

  const key = `${STORAGE_PREFIX}${state}`;
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!value || Date.now() - Number(value.createdAt || 0) > ATTEMPT_MAX_AGE_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    return value;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
};

export const clearGoogleAuthAttempt = (state) => {
  if (state) sessionStorage.removeItem(`${STORAGE_PREFIX}${state}`);
};
