import {
  csrfCookieName,
  getRequestCsrfToken,
} from "../utils/csrfToken.js";

const protectedMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const exemptPaths = new Set(["/api/v1/auth/csrf", "/auth/csrf"]);

export const csrfMiddleware = (req, res, next) => {
  if (!protectedMethods.has(req.method) || exemptPaths.has(req.path)) {
    return next();
  }

  const cookieToken = req.cookies?.[csrfCookieName];
  const headerToken = getRequestCsrfToken(req);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({
      success: false,
      code: "SECURITY_TOKEN_INVALID",
      message:
        "Your security session has expired. Refresh the page and try again.",
    });
  }

  return next();
};
