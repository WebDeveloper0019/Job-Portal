import crypto from "crypto";

const CSRF_COOKIE_NAME = "kj_csrf_token";
const CSRF_HEADER_NAME = "x-csrf-token";

export const csrfCookieName = CSRF_COOKIE_NAME;
export const csrfHeaderName = CSRF_HEADER_NAME;

const getCookieOptions = () => ({
  httpOnly: false,
  secure: process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
  maxAge: Number(process.env.CSRF_COOKIE_MAX_AGE_MS || 60 * 60 * 1000),
});

export const createCsrfToken = () => crypto.randomBytes(32).toString("hex");

export const setCsrfCookie = (res, token = createCsrfToken()) => {
  res.cookie(CSRF_COOKIE_NAME, token, getCookieOptions());
  return token;
};

export const clearCsrfCookie = (res) => {
  res.clearCookie(CSRF_COOKIE_NAME, {
    ...getCookieOptions(),
    maxAge: undefined,
  });
};

export const getRequestCsrfToken = (req) =>
  req.headers[CSRF_HEADER_NAME] || req.headers[CSRF_HEADER_NAME.toLowerCase()];
