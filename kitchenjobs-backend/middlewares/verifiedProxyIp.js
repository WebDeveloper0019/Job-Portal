import crypto from "crypto";

const MAX_SIGNATURE_AGE_MS = 60_000;

const safeEqual = (left, right) => {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const verifiedProxyIp = (req, _res, next) => {
  const secret = process.env.PROXY_SHARED_SECRET;
  const clientIp = String(req.get("x-kj-client-ip") || "").trim().slice(0, 80);
  const timestamp = String(
    req.get("x-kj-client-ip-timestamp") || ""
  ).trim();
  const signature = String(
    req.get("x-kj-client-ip-signature") || ""
  ).trim();

  if (secret && clientIp && timestamp && signature) {
    const timestampMs = Number(timestamp);
    const fresh =
      Number.isFinite(timestampMs) &&
      Math.abs(Date.now() - timestampMs) <= MAX_SIGNATURE_AGE_MS;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}\n${clientIp}`)
      .digest("hex");
    if (fresh && safeEqual(signature, expected)) {
      req.verifiedClientIp = clientIp;
    }
  }

  next();
};

export const getVerifiedRequestIp = (req) =>
  String(
    req.verifiedClientIp ||
      req.socket?.remoteAddress ||
      req.connection?.remoteAddress ||
      "unknown"
  ).slice(0, 80);
