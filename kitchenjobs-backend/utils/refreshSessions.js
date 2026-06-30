import crypto from "crypto";
import RefreshSession from "../models/RefreshSession.js";

const refreshDays = () => {
  const days = Number(process.env.REFRESH_SESSION_DAYS || 30);
  return Number.isFinite(days) && days > 0 ? Math.min(days, 90) : 30;
};

const getRefreshPepper = () => {
  const pepper = process.env.REFRESH_TOKEN_PEPPER || process.env.JWT_ACCESS_SECRET;
  if (!pepper || pepper.length < 32) {
    throw new Error("REFRESH_TOKEN_PEPPER must be configured with at least 32 characters.");
  }
  return pepper;
};

export const createRefreshToken = () => crypto.randomBytes(48).toString("base64url");

export const hashRefreshToken = (token) =>
  crypto
    .createHmac("sha256", getRefreshPepper())
    .update(String(token || ""))
    .digest("hex");

export const getRefreshSessionExpiry = () =>
  new Date(Date.now() + refreshDays() * 24 * 60 * 60 * 1000);

export const buildRefreshSessionMeta = (req) => ({
  userAgent: String(req.get("user-agent") || "").slice(0, 300),
  ip: String(req.ip || req.socket?.remoteAddress || "").slice(0, 80),
});

export const createRefreshSession = async ({ user, req, familyId }) => {
  const token = createRefreshToken();
  const session = await RefreshSession.create({
    user: user._id,
    tokenHash: hashRefreshToken(token),
    familyId: familyId || crypto.randomUUID(),
    tokenVersion: Number(user.tokenVersion || 0),
    expiresAt: getRefreshSessionExpiry(),
    ...buildRefreshSessionMeta(req),
  });

  return { token, session };
};

export const revokeRefreshFamily = async (familyId) => {
  if (!familyId) return;
  await RefreshSession.updateMany(
    { familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

export const revokeUserRefreshSessions = async (userId) => {
  if (!userId) return;
  await RefreshSession.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};
