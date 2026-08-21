import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const authSource = fs.readFileSync(
  new URL("../controllers/auth.controller.js", import.meta.url),
  "utf8"
);
const candidateSource = fs.readFileSync(
  new URL("../controllers/candidateController.js", import.meta.url),
  "utf8"
);
const authRoutesSource = fs.readFileSync(
  new URL("../routes/auth.routes.js", import.meta.url),
  "utf8"
);
const appSource = fs.readFileSync(
  new URL("../app.js", import.meta.url),
  "utf8"
);
const userModelSource = fs.readFileSync(
  new URL("../models/user.model.js", import.meta.url),
  "utf8"
);
const emailTemplatesSource = fs.readFileSync(
  new URL("../utils/emailTemplates.js", import.meta.url),
  "utf8"
);

test("candidate email changes require a separate OTP tied to the new email", () => {
  assert.match(authSource, /sanitizeEmail\(req\.body\?\.email \?\? user\?\.email\)/);
  assert.match(authSource, /createAndSendEmailVerificationOtp\(user, email\)/);
  assert.match(authSource, /purpose: "email_verification", email/);
  assert.match(authSource, /user\.email = email/);
  assert.match(authSource, /code: "EMAIL_ALREADY_USED"/);
});

test("candidate phone changes retain their independent SMS OTP flow", () => {
  assert.match(authSource, /purpose: "phone_verification"/);
  assert.match(authSource, /verifyAuthOtpRecord\(\{[\s\S]*?phone,[\s\S]*?purpose: "phone_verification"/);
  assert.match(authSource, /user\.phone = phone/);
  assert.match(authSource, /code: "PHONE_ALREADY_USED"/);
});

test("candidate settings update name and role without changing contact fields", () => {
  assert.match(candidateSource, /const accountName = req\.body\.name/);
  assert.match(candidateSource, /updates\.headline = sanitizeText\(req\.body\.headline, 140\)/);
  assert.doesNotMatch(candidateSource, /updates\.(?:email|phone)\s*=/);
});

test("password changes immediately revoke every refresh session", () => {
  const resetFlow = authSource.match(
    /export const resetPasswordWithOtp[\s\S]*?export const sendPhoneVerificationOtp/
  )?.[0] || "";

  assert.match(resetFlow, /user\.tokenVersion = Number\(user\.tokenVersion \|\| 0\) \+ 1/);
  assert.match(resetFlow, /revokeUserRefreshSessions\(user\._id\)/);
});

test("authenticated password changes verify the current password and revoke all sessions", () => {
  const changeFlow = authSource.match(
    /export const changePassword[\s\S]*?export const sendPhoneVerificationOtp/
  )?.[0] || "";

  assert.match(authRoutesSource, /router\.post\("\/password\/change", protect, changePassword\)/);
  assert.match(appSource, /"\/api\/v1\/auth\/password\/change"/);
  assert.match(changeFlow, /user\.comparePassword\(currentPassword\)/);
  assert.match(changeFlow, /user\.comparePassword\(newPassword\)/);
  assert.match(changeFlow, /code: "CURRENT_PASSWORD_INCORRECT"/);
  assert.match(changeFlow, /code: "PASSWORD_REUSE_NOT_ALLOWED"/);
  assert.match(changeFlow, /user\.tokenVersion = Number\(user\.tokenVersion \|\| 0\) \+ 1/);
  assert.match(changeFlow, /revokeUserRefreshSessions\(user\._id\)/);
  assert.match(changeFlow, /clearAccessCookie\(res\)/);
  assert.match(changeFlow, /clearRefreshCookie\(res\)/);
  assert.match(changeFlow, /clearCsrfCookie\(res\)/);
});

test("new Google registrations receive an expiring one-time password setup credential", () => {
  const googleFlow = authSource.match(
    /export const googleAuth[\s\S]*?export const refreshSession/
  )?.[0] || "";
  const temporaryFlow = authSource.match(
    /export const replaceTemporaryPassword[\s\S]*?export const sendPhoneVerificationOtp/
  )?.[0] || "";

  assert.match(userModelSource, /temporaryPasswordHash:[\s\S]*?select: false/);
  assert.match(userModelSource, /temporaryPasswordExpiresAt:[\s\S]*?select: false/);
  assert.match(googleFlow, /GOOGLE_TEMPORARY_PASSWORD_DAYS \* 24 \* 60 \* 60 \* 1000/);
  assert.match(googleFlow, /temporaryPasswordHash: await hashPassword\(temporaryPassword\)/);
  assert.match(googleFlow, /temporaryPasswordExpiresAt/);
  assert.match(emailTemplatesSource, /Create my password/);
  assert.match(emailTemplatesSource, /Do not share this temporary password/);
  assert.match(authRoutesSource, /router\.post\("\/password\/replace-temporary", replaceTemporaryPassword\)/);
  assert.match(appSource, /"\/api\/v1\/auth\/password\/replace-temporary"/);
  assert.match(temporaryFlow, /verifyPassword\([\s\S]*?temporaryPasswordHash/);
  assert.match(temporaryFlow, /temporaryPasswordExpiresAt\.getTime\(\) <= Date\.now\(\)/);
  assert.match(temporaryFlow, /user\.temporaryPasswordHash = undefined/);
  assert.match(temporaryFlow, /revokeUserRefreshSessions\(user\._id\)/);
});
