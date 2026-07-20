import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  getSafePagination,
  getSafeSearchRegex,
} from "../utils/querySafety.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("search regex escapes attacker-controlled metacharacters", () => {
  const regex = getSafeSearchRegex("chef.*(admin)");
  assert.equal(regex.test("chef.*(admin)"), true);
  assert.equal(regex.test("chefZZadmin"), false);
});

test("pagination is bounded", () => {
  assert.deepEqual(getSafePagination({ page: "999999", limit: "999" }), {
    page: 1000,
    limit: 50,
    skip: 49950,
  });
});

test("registration uses random OTP, dedicated pepper and MSG91", async () => {
  const auth = await read("../controllers/auth.controller.js");
  assert.match(auth, /crypto\.randomInt\(100000, 1000000\)/);
  assert.match(auth, /process\.env\.OTP_PEPPER/);
  assert.match(auth, /sendOtp\(phone, otp, "registration"\)/);
  const msg91 = await read("../utils/msg91.js");
  assert.match(msg91, /MSG91_REGISTRATION_OTP_TEMPLATE_ID/);
  assert.match(msg91, /MSG91_LOGIN_OTP_TEMPLATE_ID/);
  assert.match(msg91, /MSG91_RESET_PASSWORD_OTP_TEMPLATE_ID/);
  assert.doesNotMatch(auth, /DUMMY_REGISTRATION_OTP/);
});

test("JWTs support immediate account-wide revocation", async () => {
  const [authMiddleware, token, authController] = await Promise.all([
    read("../middlewares/auth.middleware.js"),
    read("../utils/generateToken.js"),
    read("../controllers/auth.controller.js"),
  ]);
  assert.match(token, /tokenVersion/);
  assert.match(authMiddleware, /decoded\.tokenVersion/);
  assert.match(authController, /\$inc: \{ tokenVersion: 1 \}/);
});

test("invalid sessions are cleared and return user-friendly error codes", async () => {
  const authMiddleware = await read("../middlewares/auth.middleware.js");
  assert.match(authMiddleware, /clearAccessCookie/);
  assert.match(authMiddleware, /SESSION_EXPIRED/);
  assert.match(authMiddleware, /SESSION_REVOKED/);
  assert.match(authMiddleware, /Please sign in again/);
  assert.doesNotMatch(authMiddleware, /User not found or inactive/);
});

test("shared error middleware converts database validation errors", async () => {
  const errorMiddleware = await read("../middlewares/errorMiddleware.js");
  assert.match(errorMiddleware, /VALIDATION_FAILED/);
  assert.match(errorMiddleware, /DUPLICATE_VALUE/);
  assert.match(errorMiddleware, /fieldErrors/);
  assert.match(errorMiddleware, /Please review the highlighted fields/);
});

test("rate limiting uses only verified proxy or socket addresses", async () => {
  const limiter = await read("../middlewares/valkeyRateLimit.js");
  assert.doesNotMatch(limiter, /x-forwarded-for/i);
  assert.match(limiter, /getVerifiedRequestIp\(req\)/);
});

test("recruiters cannot self-assign premium job fields", async () => {
  const recruiter = await read("../controllers/recruiterController.js");
  const allowedFields = recruiter.slice(
    recruiter.indexOf("const allowedJobFields"),
    recruiter.indexOf("const recruiterApplicationStatuses")
  );
  assert.doesNotMatch(allowedFields, /isFeatured|isUrgent|status/);
  assert.match(recruiter, /assertRecruiterCanPublishJob/);
  const plans = await read("../utils/recruiterPlans.js");
  assert.match(plans, /verification\?\.\s*status !== "verified"/);
});

test("passwords use a server-side pepper with legacy upgrade support", async () => {
  const passwordSecurity = await read("../utils/passwordSecurity.js");
  assert.match(passwordSecurity, /PASSWORD_PEPPER/);
  assert.match(passwordSecurity, /createHmac\("sha256"/);
  assert.match(passwordSecurity, /needsUpgrade/);
});
