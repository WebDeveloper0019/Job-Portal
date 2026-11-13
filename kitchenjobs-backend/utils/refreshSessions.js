import crypto from "crypto";
import RefreshSession from "../models/RefreshSession.js";
import { getVerifiedRequestIp } from "../middlewares/verifiedProxyIp.js";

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
  ip: getVerifiedRequestIp(req),
});

export const createRefreshSession = async ({
  user,
  req,
  familyId,
  rotatedFrom,
}) => {
  const token = createRefreshToken();
  const session = await RefreshSession.create({
    user: user._id,
    tokenHash: hashRefreshToken(token),
    familyId: familyId || crypto.randomUUID(),
    tokenVersion: Number(user.tokenVersion || 0),
    expiresAt: getRefreshSessionExpiry(),
    rotatedFrom,
    ...buildRefreshSessionMeta(req),
  });

  return { token, session };
};

export const rotateRefreshSession = async ({ currentSession, user, req }) => {
  const rotationId = crypto.randomUUID();
  const now = new Date();
  const claimTimeoutMs = Math.min(
    Math.max(
      Number(process.env.REFRESH_ROTATION_CLAIM_TIMEOUT_MS || 30_000),
      5_000
    ),
    120_000
  );
  const claimed = await RefreshSession.findOneAndUpdate(
    {
      _id: currentSession._id,
      revokedAt: null,
      expiresAt: { $gt: now },
      $or: [
        { rotationId: null },
        { rotationId: { $exists: false } },
        {
          rotationStartedAt: {
            $lte: new Date(now.getTime() - claimTimeoutMs),
          },
        },
      ],
    },
    {
      $set: {
        rotationId,
        rotationStartedAt: now,
        lastUsedAt: now,
      },
    },
    { returnDocument: "after" }
  ).select("+rotationId +rotationStartedAt");

  if (!claimed) return null;

  let replacement;
  try {
    // Recover an orphan created by a process that stopped before it could
    // revoke the predecessor. No plaintext token was returned in that state.
    await RefreshSession.deleteMany({ rotatedFrom: claimed._id });
    const result = await createRefreshSession({
      user,
      req,
      familyId: claimed.familyId,
      rotatedFrom: claimed._id,
    });
    replacement = result.session;

    const revoked = await RefreshSession.updateOne(
      { _id: claimed._id, rotationId, revokedAt: null },
      {
        $set: {
          revokedAt: new Date(),
          replacedBy: replacement._id,
          lastUsedAt: new Date(),
        },
        $unset: { rotationId: 1, rotationStartedAt: 1 },
      }
    );
    if (revoked.modifiedCount !== 1) {
      await RefreshSession.deleteOne({ _id: replacement._id });
      return null;
    }
    return result;
  } catch (error) {
    if (replacement?._id) {
      await RefreshSession.deleteOne({ _id: replacement._id }).catch(() => {});
    }
    await RefreshSession.updateOne(
      { _id: claimed._id, rotationId, revokedAt: null },
      { $unset: { rotationId: 1, rotationStartedAt: 1 } }
    ).catch(() => {});
    throw error;
  }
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
