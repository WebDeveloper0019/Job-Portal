const ACCESS_COOKIE_NAME = "kj_access_token";

const isCookieSecure = () =>
  process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";

export const accessCookieName = ACCESS_COOKIE_NAME;

export const getAccessCookieOptions = () => ({
  httpOnly: true,
  secure: isCookieSecure(),
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
  maxAge: Number(process.env.ACCESS_COOKIE_MAX_AGE_MS || 15 * 60 * 1000),
});

export const setAccessCookie = (res, token) => {
  res.cookie(ACCESS_COOKIE_NAME, token, getAccessCookieOptions());
};

export const clearAccessCookie = (res) => {
  res.clearCookie(ACCESS_COOKIE_NAME, {
    ...getAccessCookieOptions(),
    maxAge: undefined,
  });
};
