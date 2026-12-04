import jwt from "jsonwebtoken";

export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      tokenVersion: Number(user.tokenVersion || 0),
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
    }
  );
};

export const generateAdminAccessToken = (user, { sessionStartedAt, expiresIn } = {}) => {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const safeSessionStartedAt = Number.isFinite(Number(sessionStartedAt))
    ? Math.min(Number(sessionStartedAt), nowSeconds)
    : nowSeconds;
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      tokenVersion: Number(user.tokenVersion || 0),
      scope: "admin",
      sessionStartedAt: safeSessionStartedAt,
    },
    process.env.JWT_ADMIN_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: expiresIn || process.env.JWT_ADMIN_ACCESS_EXPIRES || "30m",
      audience: "kitchenjobs-admin",
    }
  );
};
