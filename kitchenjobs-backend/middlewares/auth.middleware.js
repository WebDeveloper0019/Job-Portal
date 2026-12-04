import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import {
  accessCookieName,
  adminAccessCookieName,
  clearAdminAccessCookie,
  clearAccessCookie,
} from "../utils/authCookies.js";
import { finalizeAccountDeletion } from "../utils/accountDeletion.js";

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

    const user = await User.findById(decoded.userId).select("+tokenVersion +avatarKey");

    if (!user) {
      return rejectSession(res, {
        code: "SESSION_ACCOUNT_NOT_FOUND",
        message: "This session is no longer linked to an account. Please sign in again.",
      });
    }

    if (
      user.status === "blocked" &&
      user.trustSafety?.blockType === "temporary" &&
      user.trustSafety?.blockedUntil &&
      new Date(user.trustSafety.blockedUntil) <= new Date()
    ) {
      user.status = "active";
      user.trustSafety.blockType = undefined;
      user.trustSafety.blockedUntil = undefined;
      user.trustSafety.reason = undefined;
      await user.save();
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
      user.deletionScheduledAt &&
      new Date(user.deletionScheduledAt) <= new Date()
    ) {
      await finalizeAccountDeletion(user);
      clearAccessCookie(res);
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_DELETION_COMPLETED",
        message: "This account has reached its deletion date and is no longer available.",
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

export const protectAdmin = async (req, res, next) => {
  try {
    const token = req.cookies?.[adminAccessCookieName];

    if (!token) {
      return rejectSession(res, {
        code: "ADMIN_AUTH_REQUIRED",
        message: "Please sign in to the admin panel.",
        clearCookie: false,
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_ADMIN_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET,
      { audience: "kitchenjobs-admin" }
    );

    if (decoded.scope !== "admin" || decoded.role !== "admin") {
      clearAdminAccessCookie(res);
      return res.status(403).json({
        success: false,
        code: "ADMIN_ACCESS_DENIED",
        message: "This account does not have admin access.",
      });
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    const sessionStartedAt = Number(decoded.sessionStartedAt || decoded.iat || 0);
    const absoluteMaxAgeMs = Math.max(
      30 * 60 * 1000,
      Number(process.env.ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS || 8 * 60 * 60 * 1000)
    );
    if (!sessionStartedAt || (nowSeconds - sessionStartedAt) * 1000 >= absoluteMaxAgeMs) {
      clearAdminAccessCookie(res);
      return res.status(401).json({
        success: false,
        code: "ADMIN_SESSION_ABSOLUTE_EXPIRED",
        message: "Your admin work session has ended. Please sign in again.",
      });
    }

    const user = await User.findById(decoded.userId).select("+tokenVersion +avatarKey");

    if (!user || user.role !== "admin") {
      clearAdminAccessCookie(res);
      return res.status(401).json({
        success: false,
        code: "ADMIN_SESSION_INVALID",
        message: "Your admin session is no longer valid. Please sign in again.",
      });
    }

    if (user.status !== "active") {
      clearAdminAccessCookie(res);
      return res.status(403).json({
        success: false,
        code: "ADMIN_ACCOUNT_UNAVAILABLE",
        message: "This admin account is not active.",
      });
    }

    if (Number(decoded.tokenVersion || 0) !== Number(user.tokenVersion || 0)) {
      clearAdminAccessCookie(res);
      return res.status(401).json({
        success: false,
        code: "ADMIN_SESSION_REVOKED",
        message: "Your admin session is no longer active. Please sign in again.",
      });
    }

    req.user = user;
    req.adminSession = {
      sessionStartedAt,
      expiresAt: Number(decoded.exp || 0),
    };
    next();
  } catch (error) {
    clearAdminAccessCookie(res);
    return res.status(401).json({
      success: false,
      code:
        error?.name === "TokenExpiredError"
          ? "ADMIN_SESSION_EXPIRED"
          : "ADMIN_SESSION_INVALID",
      message:
        error?.name === "TokenExpiredError"
          ? "Your admin session has expired. Please sign in again."
          : "We could not verify your admin session. Please sign in again.",
    });
  }
};

