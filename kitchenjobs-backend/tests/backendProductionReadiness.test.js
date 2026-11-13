import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  isMongoTransactionReady,
  resetMongoTransactionCapabilityForTests,
  validateMongoTransactionCapability,
} from "../config/mongoTransactionCapability.js";
import { getCcavenueApiUrl } from "../utils/ccavenue.js";
import { buildDueAdminAuditFilter } from "../utils/adminAudit.js";
import { getInvoiceEnqueueAction } from "../utils/invoiceDelivery.js";
import {
  buildPaymentReconciliationFilter,
  nextPaymentReconciliationAt,
  paymentStatusMatchesTransaction,
} from "../utils/paymentReconciliation.js";
import { assertCompanyRoleAssignment } from "../controllers/companyController.js";

const source = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("production Mongo capability accepts replica sets and rejects standalone topology", async () => {
  resetMongoTransactionCapabilityForTests();
  const replica = {
    readyState: 1,
    db: { admin: () => ({ command: async () => ({ setName: "rs0" }) }) },
  };
  const result = await validateMongoTransactionCapability({ connection: replica, required: true });
  assert.deepEqual(result, { supported: true, topology: "replica_set" });
  assert.equal(isMongoTransactionReady(), true);

  const standalone = {
    readyState: 1,
    db: { admin: () => ({ command: async () => ({ isWritablePrimary: true }) }) },
  };
  await assert.rejects(
    validateMongoTransactionCapability({ connection: standalone, required: true }),
    /replica set or mongos/
  );
  assert.equal(isMongoTransactionReady(), false);
});

test("CCAvenue order-status API is pinned to its dedicated mode-specific host", () => {
  const previous = process.env.CCAVENUE_API_URL;
  try {
    delete process.env.CCAVENUE_API_URL;
    assert.equal(
      getCcavenueApiUrl({ mode: "test" }),
      "https://apitest.ccavenue.com/apis/servlet/DoWebTrans"
    );
    assert.equal(
      getCcavenueApiUrl({ mode: "live" }),
      "https://api.ccavenue.com/apis/servlet/DoWebTrans"
    );
    process.env.CCAVENUE_API_URL = "https://secure.ccavenue.com/transaction/transaction.do";
    assert.throws(() => getCcavenueApiUrl({ mode: "live" }), /invalid configuration/);
  } finally {
    if (previous === undefined) delete process.env.CCAVENUE_API_URL;
    else process.env.CCAVENUE_API_URL = previous;
  }
});

test("payment reconciliation includes stale processing orders and verifies exact settlement", () => {
  const now = new Date("2026-07-17T12:00:00.000Z");
  const filter = buildPaymentReconciliationFilter(now);
  assert.equal(filter.createdAt.$lte.toISOString(), "2026-07-17T11:45:00.000Z");
  assert.equal(filter.$and[0].$or[1].status, "processing");
  assert.equal(
    filter.$and[0].$or[1].processingAt.$lt.toISOString(),
    "2026-07-17T11:55:00.000Z"
  );

  const transaction = { providerSessionId: "ORDER-1", amount: 12345, currency: "INR" };
  const gateway = {
    order_status: "Successful",
    order_no: "ORDER-1",
    order_amt: "123.45",
    order_currncy: "INR",
  };
  assert.equal(paymentStatusMatchesTransaction(gateway, transaction), true);
  assert.equal(paymentStatusMatchesTransaction({ ...gateway, order_amt: "123.44" }, transaction), false);
  assert.equal(paymentStatusMatchesTransaction({ ...gateway, order_no: "ORDER-2" }, transaction), false);
  assert.ok(nextPaymentReconciliationAt(9, now) > now);
});

test("stale audit processing is recoverable and invoice enqueue preserves terminal delivery", () => {
  const now = new Date("2026-07-17T12:00:00.000Z");
  const filter = buildDueAdminAuditFilter(now);
  assert.equal(filter.$or[1].status, "processing");
  assert.equal(filter.$or[1].lockedAt.$lt.toISOString(), "2026-07-17T11:50:00.000Z");
  assert.equal(getInvoiceEnqueueAction("sent"), "preserve");
  assert.equal(getInvoiceEnqueueAction("processing"), "update_only");
  assert.equal(getInvoiceEnqueueAction("failed"), "schedule");
});

test("delegated company admins cannot confer privileged roles", () => {
  assert.doesNotThrow(() => assertCompanyRoleAssignment({ role: "owner" }, "admin"));
  assert.doesNotThrow(() => assertCompanyRoleAssignment({ role: "hr_admin" }, "recruiter"));
  assert.throws(
    () => assertCompanyRoleAssignment({ role: "hr_admin" }, "admin"),
    /Only the company owner/
  );
  assert.throws(
    () => assertCompanyRoleAssignment({ role: "admin" }, "billing"),
    /Only the company owner/
  );
});

const productionEnvironment = () => {
  const env = { ...process.env };
  const secret = (label) => `${label}-${"x".repeat(40)}`;
  Object.assign(env, {
    NODE_ENV: "production",
    JWT_ACCESS_SECRET: secret("access"),
    JWT_ADMIN_ACCESS_SECRET: secret("admin"),
    REFRESH_TOKEN_PEPPER: secret("refresh"),
    PASSWORD_PEPPER: secret("password"),
    OTP_PEPPER: secret("otp"),
    NEWSLETTER_TOKEN_SECRET: secret("newsletter"),
    JOB_ALERT_TRACKING_SECRET: secret("job-alert"),
    JOB_CURSOR_SECRET: secret("job-cursor"),
    PROXY_SHARED_SECRET: secret("proxy"),
    MSG91_WEBHOOK_SECRET: secret("msg91-webhook"),
    CLIENT_URL: "https://kitchenjobs.example",
    SERVER_URL: "https://api.kitchenjobs.example",
    API_PUBLIC_URL: "https://api.kitchenjobs.example/api/v1",
    GEMINI_API_KEY: secret("gemini"),
    GEMINI_PAID_SERVICE_CONFIRMED: "true",
    MONGO_URI: "mongodb://db.example:27017/kitchenjobs?replicaSet=rs0",
    CCAVENUE_MODE: "live",
    CCAVENUE_MERCHANT_ID: "123456",
    CCAVENUE_ACCESS_CODE: "ACCESSCODE12345678",
    CCAVENUE_WORKING_KEY: "12345678901234567890123456789012",
    CCAVENUE_ENCRYPTION_VERSION: "aes128",
    CCAVENUE_API_URL: "https://api.ccavenue.com/apis/servlet/DoWebTrans",
    ALLOW_TEST_PAYMENT_GATEWAY: "false",
    R2_ACCOUNT_ID: "account",
    R2_ACCESS_KEY_ID: "access",
    R2_SECRET_ACCESS_KEY: "secret",
    R2_PUBLIC_BUCKET: "public-assets",
    R2_PRIVATE_BUCKET: "private-assets",
    R2_PUBLIC_URL: "https://media.kitchenjobs.example",
    RESEND_API_KEY: "re_live_key",
    EMAIL_FROM: "KitchenJobs <no-reply@kitchenjobs.example>",
    MSG91_AUTH_KEY: "msg91-key",
    MSG91_REGISTRATION_OTP_TEMPLATE_ID: "registration-template",
    MSG91_LOGIN_OTP_TEMPLATE_ID: "login-template",
    MSG91_RESET_PASSWORD_OTP_TEMPLATE_ID: "reset-template",
    MSG91_WHATSAPP_INTEGRATED_NUMBER: "917900540030",
    MSG91_WHATSAPP_JOB_ALERT_TEMPLATE: "new_job_alert",
    MSG91_WHATSAPP_INTERVIEW_SCHEDULED_TEMPLATE: "interview_scheduled_utility",
    MSG91_WHATSAPP_INTERVIEW_REMINDER_TEMPLATE: "interview_reminder",
    MSG91_WHATSAPP_APPLICATION_STATUS_TEMPLATE: "application_status_update",
    MSG91_WHATSAPP_APPLICATION_SUBMITTED_TEMPLATE: "application_submitted",
    MSG91_WHATSAPP_CANDIDATE_INVITE_TEMPLATE: "candidate_invited_to_apply",
    CLAMAV_HOST: "clamav.internal",
    MALWARE_SCAN_REQUIRED: "true",
    GOOGLE_CLIENT_ID: "google-client.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "google-client-secret",
    GSTVERIFY_API_KEY: "gst-key",
    GSTVERIFY_API_URL: "https://gstverify.example/api/v1",
    INVOICE_SUPPLIER_NAME: "KitchenJobs Test",
    INVOICE_SUPPLIER_ADDRESS: "Test address, Delhi, India",
    INVOICE_SUPPLIER_STATE: "Delhi",
    INVOICE_SUPPLIER_GSTIN: "07AKJPG8100A3ZQ",
    INVOICE_SUPPLIER_EMAIL: "billing@kitchenjobs.example",
    INVOICE_GST_RATE: "18",
    INVOICE_SAC_CODE: "998313",
    COOKIE_SECURE: "true",
    COOKIE_SAME_SITE: "lax",
    TRUST_PROXY_HOPS: "1",
    VALKEY_URL: "redis://cache.internal:6379",
  });
  delete env.CCAVENUE_PAYMENT_URL;
  delete env.CCAVENUE_ENCRYPTION_KEY;
  return env;
};

const runRuntimeValidator = (env) => {
  const moduleUrl = new URL("../config/validateRuntimeConfiguration.js", import.meta.url).href;
  return spawnSync(
    process.execPath,
    ["--input-type=module", "--eval", `import { validateRuntimeConfiguration } from ${JSON.stringify(moduleUrl)}; validateRuntimeConfiguration();`],
    { cwd: fileURLToPath(new URL("..", import.meta.url)), env, encoding: "utf8" }
  );
};

test("production runtime validation requires dedicated secrets and live payment mode", () => {
  const valid = productionEnvironment();
  const success = runRuntimeValidator(valid);
  assert.equal(success.status, 0, success.stderr);

  const reused = { ...valid, JWT_ADMIN_ACCESS_SECRET: valid.JWT_ACCESS_SECRET };
  const reusedResult = runRuntimeValidator(reused);
  assert.notEqual(reusedResult.status, 0);
  assert.match(reusedResult.stderr, /dedicated secret/);

  const testGateway = {
    ...valid,
    CCAVENUE_MODE: "test",
    CCAVENUE_API_URL: "https://apitest.ccavenue.com/apis/servlet/DoWebTrans",
  };
  const testResult = runRuntimeValidator(testGateway);
  assert.notEqual(testResult.status, 0);
  assert.match(testResult.stderr, /CCAVENUE_MODE must be live/);

  const publicBind = { ...valid, API_BIND_HOST: "0.0.0.0" };
  const publicBindResult = runRuntimeValidator(publicBind);
  assert.notEqual(publicBindResult.status, 0);
  assert.match(publicBindResult.stderr, /loopback address/);
});

test("refunds use pending gateway semantics and resource credits use conditional claims", async () => {
  const [admin, recruiter] = await Promise.all([
    source("../controllers/adminController.js"),
    source("../controllers/recruiterController.js"),
  ]);
  assert.match(admin, /status: "refund_pending"/);
  assert.match(admin, /Only a gateway-pending refund can be settled/);
  assert.match(admin, /Refund settlement requires MongoDB transaction support/);
  assert.match(recruiter, /isFeatured: \{ \$ne: true \}/);
  assert.match(recruiter, /\["advanced", "enterprise"\]\.includes/);
  assert.match(recruiter, /recruiter\.company && !membershipCan/);
});
