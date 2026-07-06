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

export const generateAdminAccessToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      tokenVersion: Number(user.tokenVersion || 0),
      scope: "admin",
    },
    process.env.JWT_ADMIN_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: process.env.JWT_ADMIN_ACCESS_EXPIRES || "10m",
      audience: "kitchenjobs-admin",
    }
  );
};
