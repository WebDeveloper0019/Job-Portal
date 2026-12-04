const ACCESS_COOKIE_NAME = "kj_access_token";
const ADMIN_ACCESS_COOKIE_NAME = "kj_admin_access_token";
const REFRESH_COOKIE_NAME = "kj_refresh_token";

const isCookieSecure = () =>
  process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";

export const accessCookieName = ACCESS_COOKIE_NAME;
export const adminAccessCookieName = ADMIN_ACCESS_COOKIE_NAME;
export const refreshCookieName = REFRESH_COOKIE_NAME;

export const getAccessCookieOptions = () => ({
  httpOnly: true,
  secure: isCookieSecure(),
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
  maxAge: Number(process.env.ACCESS_COOKIE_MAX_AGE_MS || 15 * 60 * 1000),
});

export const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: isCookieSecure(),
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
  maxAge: Number(
    process.env.REFRESH_COOKIE_MAX_AGE_MS || 30 * 24 * 60 * 60 * 1000
  ),
});

export const setRefreshCookie = (res, token) => {
  res.cookie(REFRESH_COOKIE_NAME, token, getRefreshCookieOptions());
};
export const setAccessCookie = (res, token) => {
  res.cookie(ACCESS_COOKIE_NAME, token, getAccessCookieOptions());
};

export const setAdminAccessCookie = (res, token, { maxAgeMs } = {}) => {
  res.cookie(ADMIN_ACCESS_COOKIE_NAME, token, {
    ...getAccessCookieOptions(),
    maxAge: Number.isFinite(Number(maxAgeMs))
      ? Math.max(1, Number(maxAgeMs))
      : Number(process.env.ADMIN_ACCESS_COOKIE_MAX_AGE_MS || 30 * 60 * 1000),
  });
};

export const clearAccessCookie = (res) => {
  res.clearCookie(ACCESS_COOKIE_NAME, {
    ...getAccessCookieOptions(),
    maxAge: undefined,
  });
};

export const clearAdminAccessCookie = (res) => {
  res.clearCookie(ADMIN_ACCESS_COOKIE_NAME, {
    ...getAccessCookieOptions(),
    maxAge: undefined,
  });
};

export const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: undefined,
  });
};
