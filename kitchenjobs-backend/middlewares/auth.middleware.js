import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import {
  accessCookieName,
  clearAccessCookie,
} from "../utils/authCookies.js";

const rejectSession = (res, { code, message, clearCookie = true }) => {
  if (clearCookie) clearAccessCookie(res);

  return res.status(401).json({
    success: false,
    code,
    message,
  });
};

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    const cookieToken = req.cookies?.[accessCookieName];

    if (!cookieToken && (!authHeader || !authHeader.startsWith("Bearer "))) {
      return rejectSession(res, {
        code: "AUTH_REQUIRED",
        message: "Please sign in to continue.",
        clearCookie: false,
      });
    }

    const token = cookieToken || authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.userId).select("+tokenVersion");

    if (!user) {
      return rejectSession(res, {
        code: "SESSION_ACCOUNT_NOT_FOUND",
        message: "This session is no longer linked to an account. Please sign in again.",
      });
    }

    if (user.status === "blocked") {
      clearAccessCookie(res);
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_BLOCKED",
        message:
          "Your account is temporarily restricted. Please contact KitchenJobs support.",
      });
    }

    if (user.status !== "active") {
      clearAccessCookie(res);
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_UNAVAILABLE",
        message: "This account is no longer available. Please contact KitchenJobs support.",
      });
    }

    if (
      Number(decoded.tokenVersion || 0) !== Number(user.tokenVersion || 0)
    ) {
      return rejectSession(res, {
        code: "SESSION_REVOKED",
        message: "Your session is no longer active. Please sign in again.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return rejectSession(res, {
      code:
        error?.name === "TokenExpiredError"
          ? "SESSION_EXPIRED"
          : "SESSION_INVALID",
      message:
        error?.name === "TokenExpiredError"
          ? "Your session has expired. Please sign in again."
          : "We could not verify your session. Please sign in again.",
    });
  }
};

export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        code: "ACCESS_DENIED",
        message: "You do not have access to this page.",
      });
    }

    next();
  };
};
