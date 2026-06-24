import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { accessCookieName } from "../utils/authCookies.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    const cookieToken = req.cookies?.[accessCookieName];

    if (!cookieToken && (!authHeader || !authHeader.startsWith("Bearer "))) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Token missing.",
      });
    }

    const token = cookieToken || authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.userId).select("+tokenVersion");

    if (
      !user ||
      user.status !== "active" ||
      Number(decoded.tokenVersion || 0) !== Number(user.tokenVersion || 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. User not found or inactive.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Invalid or expired token.",
    });
  }
};

export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden. You do not have permission.",
      });
    }

    next();
  };
};
