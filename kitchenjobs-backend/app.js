import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import authRoutes from "./routes/auth.routes.js";
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import applicationRoutes from "./routes/applicationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import inquiryRoutes from "./routes/inquiryRoutes.js";
import masterDataRoutes from "./routes/masterDataRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import jobAlertRoutes from "./routes/jobAlertRoutes.js";
import newsletterRoutes from "./routes/newsletterRoutes.js";
import blogRoutes from "./routes/blogRoutes.js";
import promotionRoutes from "./routes/promotionRoutes.js";
import siteSettingsRoutes from "./routes/siteSettingsRoutes.js";
import helpArticleRoutes from "./routes/helpArticleRoutes.js";
import supportTicketRoutes from "./routes/supportTicketRoutes.js";
import supportAdminRoutes from "./routes/supportAdminRoutes.js";
import trustSafetyRoutes from "./routes/trustSafetyRoutes.js";
import {
  getRecruiterBillingCatalog,
  handleRecruiterCcavenueReturn,
} from "./controllers/recruiterBillingController.js";
import { handleCandidateCcavenueReturn } from "./controllers/candidateBillingController.js";
import { handleMsg91WhatsappWebhook } from "./controllers/msg91WebhookController.js";
import { notFoundMiddleware } from "./middlewares/notFoundMiddleware.js";
import { errorMiddleware } from "./middlewares/errorMiddleware.js";
import { valkeyRateLimit } from "./middlewares/valkeyRateLimit.js";
import { csrfMiddleware } from "./middlewares/csrfMiddleware.js";
import { verifiedProxyIp } from "./middlewares/verifiedProxyIp.js";
import { requestContext } from "./middlewares/requestContext.js";
import {
  getOverloadStats,
  overloadProtection,
} from "./middlewares/overloadProtection.js";
import { isValkeyReady } from "./config/valkey.js";
import { isMongoTransactionReady } from "./config/mongoTransactionCapability.js";

const app = express();
const slowApiLogMs = Number(process.env.SLOW_API_LOG_MS || 750);
const publicCacheableApiPrefixes = [
  "/api/v1/jobs",
  "/api/v1/companies/public",
  "/api/v1/master-data",
  "/api/v1/blogs",
  "/api/v1/billing/recruiter-catalog",
  "/api/v1/promotions/featured",
  "/api/v1/site-settings",
  "/api/v1/help-articles",
];

const isPublicCacheableApiRequest = (req) =>
  req.method === "GET" &&
  publicCacheableApiPrefixes.some((prefix) =>
    req.originalUrl.startsWith(prefix)
  );

const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
app.set("trust proxy", Number.isInteger(trustProxyHops) && trustProxyHops > 0
  ? trustProxyHops
  : false);

app.use(helmet());
app.use(compression());
app.use(cookieParser());
app.use(verifiedProxyIp);
app.use(requestContext);
app.use((req, res, next) => {
  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    if (req.originalUrl?.startsWith("/api/") && durationMs >= slowApiLogMs) {
      console.warn(
        JSON.stringify({
          event: "slow_api_request",
          method: req.method,
          path: req.originalUrl,
          status: res.statusCode,
          durationMs: Math.round(durationMs),
          requestId: req.id,
        })
      );
    }
  });

  next();
});

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(overloadProtection);

app.get("/health/live", (_req, res) => {
  res.status(200).json({ success: true, status: "live" });
});
app.get("/health/ready", (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  const valkeyRequired =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VALKEY_URL?.trim());
  const valkeyReady = !valkeyRequired || isValkeyReady();
  const transactionsRequired = process.env.NODE_ENV === "production";
  const transactionsReady = !transactionsRequired || isMongoTransactionReady();
  const capacity = getOverloadStats();
  const ready =
    databaseReady && valkeyReady && transactionsReady && !capacity.overloaded;
  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "not_ready",
    checks: {
      database: databaseReady,
      transactions: transactionsReady,
      valkey: valkeyReady,
      capacity: !capacity.overloaded,
    },
    capacity: {
      activeRequests: capacity.activeRequests,
      maxConcurrentRequests: capacity.maxConcurrentRequests,
    },
  });
});

app.post(
  "/api/v1/recruiter/billing/ccavenue/return",
  express.urlencoded({ extended: false, limit: "32kb" }),
  handleRecruiterCcavenueReturn
);
app.post(
  "/api/v1/candidate/billing/ccavenue/return",
  express.urlencoded({ extended: false, limit: "32kb" }),
  handleCandidateCcavenueReturn
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(mongoSanitize());
app.use(hpp());
app.post("/api/v1/webhooks/msg91/whatsapp", handleMsg91WhatsappWebhook);
app.use("/api/v1", (req, res, next) => {
  if (isPublicCacheableApiRequest(req)) {
    res.setHeader(
      "Cache-Control",
      "public, max-age=30, s-maxage=60, stale-while-revalidate=300"
    );
  } else {
    res.setHeader("Cache-Control", "private, no-store");
  }
  next();
});
app.use("/api/v1", csrfMiddleware);
app.get("/api/v1/billing/recruiter-catalog", getRecruiterBillingCatalog);

const generalApiLimiter = valkeyRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  keyPrefix: "rate-limit:api",
});

app.use(
  "/api/v1/jobs",
  valkeyRateLimit({
    windowMs: 60 * 1000,
    max: 120,
    keyPrefix: "rate-limit:public-jobs",
    message: "Too many job-search requests. Please slow down.",
  })
);

app.use("/api", (req, res, next) => {
  if (req.method === "GET" && req.path.startsWith("/v1/jobs")) {
    return next();
  }

  return generalApiLimiter(req, res, next);
});

app.use(
  [
    "/api/v1/auth/login",
    "/api/v1/auth/login/send-otp",
    "/api/v1/auth/login/verify-otp",
    "/api/v1/auth/refresh",
    "/api/v1/admin-auth/login",
    "/api/v1/admin-auth/login/verify-otp",
    "/api/v1/auth/register/send-otp",
    "/api/v1/auth/register/verify-otp",
    "/api/v1/auth/password/send-reset-otp",
    "/api/v1/auth/password/reset-with-otp",
    "/api/v1/auth/password/replace-temporary",
    "/api/v1/auth/password/change",
    "/api/v1/auth/phone/send-otp",
    "/api/v1/auth/phone/verify-otp",
  ],
  valkeyRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyPrefix: "rate-limit:auth",
    requireDistributed: true,
    message: "Too many authentication attempts. Please try again later.",
  })
);
app.use(
  "/api/v1/inquiries",
  valkeyRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    keyPrefix: "rate-limit:inquiries",
    requireDistributed: true,
    message: "Too many messages. Please try again later.",
  })
);
app.use(
  "/api/v1/support",
  valkeyRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 60,
    keyPrefix: "rate-limit:support",
    requireDistributed: true,
    message: "Too many support requests. Please try again later.",
  })
);
app.use(
  "/api/v1/help-articles/assistant",
  valkeyRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 40,
    keyPrefix: "rate-limit:support-assistant",
    requireDistributed: true,
    message: "Too many assistant messages. Please try again later.",
  })
);
app.use(
  "/api/v1/newsletter",
  valkeyRateLimit({ windowMs: 60 * 60 * 1000, max: 10, keyPrefix: "rate-limit:newsletter", requireDistributed: true, message: "Too many newsletter requests. Please try again later." })
);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/admin-auth", adminAuthRoutes);
app.use("/api/v1/admin/support", supportAdminRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/candidate", candidateRoutes);
app.use("/api/v1/jobs", jobRoutes);
app.use("/api/v1/companies", companyRoutes);
app.use("/api/v1/job-alerts", jobAlertRoutes);
app.use("/api/v1/newsletter", newsletterRoutes);
app.use("/api/v1/blogs", blogRoutes);
app.use("/api/v1/promotions", promotionRoutes);
app.use("/api/v1/site-settings", siteSettingsRoutes);
app.use("/api/v1/help-articles", helpArticleRoutes);
app.use("/api/v1/support", supportTicketRoutes);
app.use("/api/v1/trust-safety", trustSafetyRoutes);
app.use("/api/v1/recruiter", recruiterRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/inquiries", inquiryRoutes);
app.use("/api/v1/master-data", masterDataRoutes);
app.use("/api/v1", applicationRoutes);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "KitchenJobs API running",
  });
});
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;

