import crypto from "crypto";
import { getVerifiedRequestIp } from "./verifiedProxyIp.js";

export const requestContext = (req, res, next) => {
  const requestId = crypto.randomUUID();
  const startedAt = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);

  res.on("finish", () => {
    if (req.path.startsWith("/health/")) return;
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    console.log(
      JSON.stringify({
        level: res.statusCode >= 500 ? "error" : "info",
        event: "http_request",
        requestId,
        method: req.method,
        path: req.originalUrl?.split("?")[0],
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        clientIp: getVerifiedRequestIp(req),
        userId: req.user?._id ? String(req.user._id) : undefined,
      })
    );
  });
  next();
};
