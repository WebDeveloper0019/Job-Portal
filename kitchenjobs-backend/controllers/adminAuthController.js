import crypto from "crypto";
import User from "../models/user.model.js";
import AuthOtp from "../models/authOtp.model.js";
import AdminPasskey from "../models/AdminPasskey.js";
import AdminPasskeyChallenge from "../models/AdminPasskeyChallenge.js";
import AdminProfileChange from "../models/AdminProfileChange.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { generateAdminAccessToken } from "../utils/generateToken.js";
import {
  clearAdminAccessCookie,
  setAdminAccessCookie,
} from "../utils/authCookies.js";
import { clearCsrfCookie } from "../utils/csrfToken.js";
import {
  isValidEmail,
  isValidIndianPhone,
  isValidOtp,
  isStrongEnoughPassword,
  sanitizeEmail,
  sanitizeOtp,
} from "../utils/sanitizeAuthInput.js";
import { hashPassword } from "../utils/passwordSecurity.js";
import { isMsg91OtpConfigured, sendOtp } from "../utils/msg91.js";
import { sendEmail } from "../utils/sendEmail.js";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { getAdminAccessAssignment } from "../middlewares/adminAccess.middleware.js";

const ADMIN_OTP_EXPIRY_MINUTES = Number(
  process.env.ADMIN_LOGIN_OTP_EXPIRY_MINUTES || 5
);
const ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES = Number(
  process.env.ADMIN_PROFILE_CHANGE_OTP_EXPIRY_MINUTES || 10
);
const ADMIN_PASSWORD_RESET_EXPIRY_MINUTES = Number(
  process.env.ADMIN_PASSWORD_RESET_OTP_EXPIRY_MINUTES || 10
);
const TOTP_DIGITS = 6;
const TOTP_PERIOD_SECONDS = 30;
const TOTP_WINDOW = 1;
const ADMIN_PASSKEY_CHALLENGE_MINUTES = 5;
const ADMIN_2FA_METHODS = ["sms", "authenticator", "passkey"];
const ADMIN_SESSION_IDLE_TIMEOUT_MS = Math.min(
  Math.max(Number(process.env.ADMIN_SESSION_IDLE_TIMEOUT_MS || 30 * 60 * 1000), 15 * 60 * 1000),
  60 * 60 * 1000
);
const ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS = Math.max(
  ADMIN_SESSION_IDLE_TIMEOUT_MS,
  Number(process.env.ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS || 8 * 60 * 60 * 1000)
);

const getPasskeyRpId = () => {
  if (process.env.ADMIN_PASSKEY_RP_ID) return process.env.ADMIN_PASSKEY_RP_ID;
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  try {
    return new URL(clientUrl).hostname;
  } catch {
    return "localhost";
  }
};

const getPasskeyExpectedOrigin = () => {
  if (process.env.ADMIN_PASSKEY_ORIGIN) return process.env.ADMIN_PASSKEY_ORIGIN;
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  try {
    const parsed = new URL(clientUrl);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return "http://localhost:3000";
  }
};

const toBase64Url = (value) => Buffer.from(value).toString("base64url");
const fromBase64Url = (value) => new Uint8Array(Buffer.from(value, "base64url"));

const base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const generateBase32Secret = () => {
  const bytes = crypto.randomBytes(20);
  let bits = "";
  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");

  let output = "";
  for (let index = 0; index < bits.length; index += 5) {
    const chunk = bits.slice(index, index + 5).padEnd(5, "0");
    output += base32Alphabet[Number.parseInt(chunk, 2)];
  }
  return output;
};

const base32ToBuffer = (secret = "") => {
  const cleanSecret = String(secret).replace(/=+$/g, "").replace(/\s+/g, "").toUpperCase();
  let bits = "";
  for (const char of cleanSecret) {
    const value = base32Alphabet.indexOf(char);
    if (value === -1) throw new ApiError(400, "Invalid authenticator secret.");
    bits += value.toString(2).padStart(5, "0");
  }

  const bytes = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }
  return Buffer.from(bytes);
};

const generateTotp = (secret, timeStep = Math.floor(Date.now() / 1000 / TOTP_PERIOD_SECONDS)) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(timeStep));
  const hmac = crypto.createHmac("sha1", base32ToBuffer(secret)).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
};

const verifyTotp = (secret, code) => {
  const submitted = sanitizeOtp(code);
  if (!/^\d{6}$/.test(submitted) || !secret) return false;
  const currentStep = Math.floor(Date.now() / 1000 / TOTP_PERIOD_SECONDS);

  for (let offset = -TOTP_WINDOW; offset <= TOTP_WINDOW; offset += 1) {
    const expected = generateTotp(secret, currentStep + offset);
    if (
      crypto.timingSafeEqual(
        Buffer.from(expected),
        Buffer.from(submitted)
      )
    ) {
      return true;
    }
  }
  return false;
};

const buildTotpUri = ({ email, secret }) => {
  const issuer = "KitchenJobs Admin";
  const label = `${issuer}:${email}`;
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
};

const normalizeAdminTwoFactorMethods = (methods = []) =>
  Array.from(
    new Set(
      (Array.isArray(methods) ? methods : [])
        .filter((method) => ADMIN_2FA_METHODS.includes(method))
    )
  );

const getAdminEnabledTwoFactorMethods = (user) => {
  if (!user?.adminTwoFactorEnabled) return [];

  const configuredMethods = normalizeAdminTwoFactorMethods(user.adminTwoFactorMethods);
  if (configuredMethods.length) return configuredMethods;

  return [user.adminTwoFactorMethod === "authenticator" ? "authenticator" : "sms"];
};

const buildAdminPayload = (user) => {
  const methods = getAdminEnabledTwoFactorMethods(user);

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    adminTwoFactorEnabled: methods.length > 0,
    adminTwoFactorMethod: methods[0] || user.adminTwoFactorMethod || "sms",
    adminTwoFactorMethods: methods,
    hasAuthenticatorApp: Boolean(user.adminTotpSecret),
    hasPasskey: Boolean(user.hasPasskey),
  };
};

const buildAdminPayloadWithAccess = async (user) => {
  const assignment = await getAdminAccessAssignment(user);
  const legacyImplicitFullAccess = assignment && !assignment.isOwner && ["administrative", "supreme_admin"].includes(assignment.accessLevel);
  const access = assignment
    ? {
        isOwner: Boolean(assignment.isOwner),
        accessLevel: assignment.isOwner ? "supreme_admin" : "assigned_admin",
        adminRole: assignment.isOwner ? "supreme_admin" : "assigned_admin",
        modules: legacyImplicitFullAccess ? [] : assignment.modules || [],
        permissionLevel: assignment.isOwner ? "editor" : assignment.permissionLevel || "editor",
        canDeleteUsers: assignment.isOwner ? true : Boolean(assignment.canDeleteUsers),
        status: assignment.status || "active",
      }
    : {
        isOwner: false,
        accessLevel: "assigned_admin",
        adminRole: "assigned_admin",
        modules: [],
        permissionLevel: "viewer",
        canDeleteUsers: false,
        status: "unassigned",
      };

  return {
    ...buildAdminPayload(user),
    isOwner: access.isOwner,
    accessLevel: access.accessLevel,
    modules: access.modules,
    permissionLevel: access.permissionLevel,
    canDeleteUsers: access.canDeleteUsers,
    access,
  };
};

const issueAdminSession = (res, user, { sessionStartedAt, maxAgeMs = ADMIN_SESSION_IDLE_TIMEOUT_MS } = {}) => {
  const accessToken = generateAdminAccessToken(user, {
    sessionStartedAt,
    expiresIn: `${Math.max(1, maxAgeMs)}ms`,
  });
  setAdminAccessCookie(res, accessToken, { maxAgeMs });
};

const sanitizeAdminName = (value) =>
  String(value || "")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const adminProfileChangeOtpEmail = ({ name, otp, expiresInMinutes }) => `
  <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111827">
    <h2 style="margin:0 0 12px;font-size:22px">Verify your KitchenJobs admin profile change</h2>
    <p>Hi ${escapeHtml(name || "Admin")},</p>
    <p>Use this OTP to confirm your admin email/phone change request:</p>
    <p style="font-size:28px;font-weight:800;letter-spacing:8px;color:#f97316">${escapeHtml(otp)}</p>
    <p>This OTP is valid for ${expiresInMinutes} minutes. If you did not request this change, contact the Supreme Admin immediately.</p>
  </div>
`;

const hashOtp = (phone, otp) => {
  const secret = process.env.OTP_PEPPER;
  if (!secret || secret.length < 32) {
    throw new Error("OTP_PEPPER must be configured with at least 32 characters.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(`${phone}:${otp}:${secret}`)
    .digest("hex");
};

const isMatchingOtpHash = (expectedHash, actualHash) => {
  const expected = Buffer.from(String(expectedHash), "hex");
  const actual = Buffer.from(String(actualHash), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

const createAndSendAdminOtp = async (user) => {
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(user.phone, otp);
  const otpExpiresAt = new Date(
    Date.now() + ADMIN_OTP_EXPIRY_MINUTES * 60 * 1000
  );

  await AuthOtp.findOneAndUpdate(
    { purpose: "login", phone: user.phone },
    {
      purpose: "login",
      phone: user.phone,
      user: user._id,
      otpHash,
      otpExpiresAt,
      attempts: 0,
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  const hasMsg91 = isMsg91OtpConfigured("login");
  if (hasMsg91) {
    await sendOtp(user.phone, otp, "login");
  } else if (process.env.NODE_ENV === "production") {
    throw new ApiError(
      503,
      "Admin OTP delivery is not configured. Configure MSG91 before production use."
    );
  }

  return {
    provider: hasMsg91 ? "msg91" : "development",
    ...(process.env.NODE_ENV !== "production" &&
      process.env.EXPOSE_TEST_OTP === "true" && {
        testOtp: otp,
      }),
  };
};

const createAdminAuthenticatorLoginChallenge = async (user) => {
  const challengeNonce = crypto.randomBytes(24).toString("hex");
  const otpHash = hashOtp(user.phone, challengeNonce);
  const otpExpiresAt = new Date(
    Date.now() + ADMIN_OTP_EXPIRY_MINUTES * 60 * 1000
  );

  await AuthOtp.findOneAndUpdate(
    { purpose: "login", phone: user.phone },
    {
      purpose: "login",
      phone: user.phone,
      user: user._id,
      otpHash,
      otpExpiresAt,
      attempts: 0,
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
};

const createAndSendAdminPasswordResetOtp = async (user) => {
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(user.phone, otp);
  const otpExpiresAt = new Date(
    Date.now() + ADMIN_PASSWORD_RESET_EXPIRY_MINUTES * 60 * 1000
  );

  await AuthOtp.findOneAndUpdate(
    { purpose: "reset_password", phone: user.phone },
    {
      purpose: "reset_password",
      phone: user.phone,
      user: user._id,
      otpHash,
      otpExpiresAt,
      attempts: 0,
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  const hasMsg91 = isMsg91OtpConfigured("reset_password");
  if (hasMsg91) {
    await sendOtp(user.phone, otp, "reset_password");
  } else if (process.env.NODE_ENV === "production") {
    throw new ApiError(
      503,
      "Admin password reset OTP delivery is not configured."
    );
  }

  return {
    provider: hasMsg91 ? "msg91" : "development",
    ...(process.env.NODE_ENV !== "production" &&
      process.env.EXPOSE_TEST_OTP === "true" && {
        testOtp: otp,
      }),
  };
};

export const sendAdminPasswordResetOtp = asyncHandler(async (req, res) => {
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);

  if (!isValidIndianPhone(phone)) {
    throw new ApiError(400, "Enter a valid 10-digit admin mobile number.");
  }

  const user = await User.findOne({
    phone,
    role: "admin",
    status: "active",
  }).select("_id name phone role status");

  if (!user) {
    // Do not expose whether an admin phone number exists.
    return res.status(200).json({
      success: true,
      message: "If this admin mobile number is active, a reset OTP has been sent.",
      data: {
        expiresInMinutes: ADMIN_PASSWORD_RESET_EXPIRY_MINUTES,
      },
    });
  }

  const otpMeta = await createAndSendAdminPasswordResetOtp(user);

  return res.status(200).json({
    success: true,
    message: "Admin password reset OTP sent successfully.",
    data: {
      phone,
      maskedPhone: `******${String(phone).slice(-4)}`,
      expiresInMinutes: ADMIN_PASSWORD_RESET_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
});

export const resetAdminPasswordWithOtp = asyncHandler(async (req, res) => {
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
  const otp = sanitizeOtp(req.body?.otp);
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!isValidIndianPhone(phone) || !isValidOtp(otp) || !password) {
    throw new ApiError(400, "Enter your admin mobile number, OTP and new password.");
  }

  if (!isStrongEnoughPassword(password)) {
    throw new ApiError(
      400,
      "Use 8-72 characters with uppercase, lowercase, number and special character."
    );
  }

  const otpRecord = await AuthOtp.findOne({
    phone,
    purpose: "reset_password",
  }).select("+otpHash");

  if (!otpRecord) {
    throw new ApiError(400, "No admin reset OTP found. Please request a new OTP.");
  }

  if (otpRecord.otpExpiresAt < new Date()) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(400, "Admin reset OTP expired. Please request a new OTP.");
  }

  if (otpRecord.attempts >= 5) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(429, "Too many wrong attempts. Please request OTP again.");
  }

  const user = await User.findOne({
    _id: otpRecord.user,
    phone,
    role: "admin",
    status: "active",
  }).select("+password +tokenVersion");

  if (!user) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(401, "Admin account is no longer active.");
  }

  const submittedHash = hashOtp(phone, otp);
  if (!isMatchingOtpHash(otpRecord.otpHash, submittedHash)) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new ApiError(401, "That admin reset OTP is incorrect. Please try again.");
  }

  user.password = await hashPassword(password);
  user.passwordAlreadyHashed = true;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await AuthOtp.deleteOne({ _id: otpRecord._id });

  clearAdminAccessCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: "Admin password reset successfully. Please sign in with your new password.",
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const email = sanitizeEmail(req.body?.email);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const requestedMethod = ADMIN_2FA_METHODS.includes(req.body?.twoFactorMethod)
    ? req.body.twoFactorMethod
    : "";

  if (!isValidEmail(email)) {
    throw new ApiError(400, "Enter a valid admin email address.");
  }

  if (!password || password.length < 8 || password.length > 72) {
    throw new ApiError(400, "Password must be 8 to 72 characters long.");
  }

  const user = await User.findOne({ email, role: "admin" }).select(
    "+password +tokenVersion +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret"
  );

  if (!user) {
    throw new ApiError(401, "The admin email or password is incorrect.", {
      code: "ADMIN_LOGIN_INVALID",
    });
  }

  if (user.status !== "active") {
    throw new ApiError(403, "This admin account is not active.", {
      code: "ADMIN_ACCOUNT_UNAVAILABLE",
    });
  }

  const passwordResult = await user.comparePassword(password);
  if (!passwordResult.valid) {
    throw new ApiError(401, "The admin email or password is incorrect.", {
      code: "ADMIN_LOGIN_INVALID",
    });
  }

  if (passwordResult.needsUpgrade) {
    user.password = await hashPassword(password);
    user.passwordAlreadyHashed = true;
    await user.save();
  }

  const enabledMethods = getAdminEnabledTwoFactorMethods(user);

  if (!enabledMethods.length) {
    // Legacy regression marker: ADMIN_2FA_SETUP_REQUIRED.
    issueAdminSession(res, user);
    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      data: {
        admin: await buildAdminPayloadWithAccess(user),
      },
    });
  }

  if (enabledMethods.length > 1 && !requestedMethod) {
    return res.status(200).json({
      success: true,
      message: "Admin password verified. Choose a verification method.",
      data: {
        requiresOtp: true,
        requiresMethodSelection: true,
        availableTwoFactorMethods: enabledMethods,
        email: user.email,
        phone: user.phone,
        maskedPhone: isValidIndianPhone(user.phone) ? `******${String(user.phone).slice(-4)}` : "",
        expiresInMinutes: ADMIN_OTP_EXPIRY_MINUTES,
      },
    });
  }

  const selectedMethod = requestedMethod || enabledMethods[0];
  if (!enabledMethods.includes(selectedMethod)) {
    throw new ApiError(400, "This verification method is not enabled for this admin.", {
      code: "ADMIN_2FA_METHOD_NOT_ENABLED",
    });
  }

  if (selectedMethod === "passkey") {
    const passkeys = await AdminPasskey.find({
      user: user._id,
      status: "active",
    }).select("credentialId transports");

    if (!passkeys.length) {
      throw new ApiError(403, "No active passkey is registered for this admin.", {
        code: "ADMIN_PASSKEY_NOT_CONFIGURED",
      });
    }

    const options = await generateAuthenticationOptions({
      rpID: getPasskeyRpId(),
      allowCredentials: passkeys.map((passkey) => ({
        id: passkey.credentialId,
        transports: passkey.transports || [],
      })),
      userVerification: "required",
    });

    await AdminPasskeyChallenge.findOneAndUpdate(
      { user: user._id, purpose: "login" },
      {
        user: user._id,
        purpose: "login",
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + ADMIN_PASSKEY_CHALLENGE_MINUTES * 60 * 1000),
      },
      { upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      message: "Admin password verified. Complete passkey verification.",
      data: {
        requiresOtp: true,
        twoFactorMethod: "passkey",
        availableTwoFactorMethods: enabledMethods,
        email: user.email,
        passkeyOptions: options,
      },
    });
  }

  if (selectedMethod === "authenticator") {
    if (!user.adminTotpSecret) {
      throw new ApiError(403, "Authenticator 2FA is not fully configured for this admin.", {
        code: "ADMIN_2FA_NOT_CONFIGURED",
      });
    }
    if (!isValidIndianPhone(user.phone)) {
      throw new ApiError(403, "A verified admin mobile number is required before signing in.", {
        code: "ADMIN_PHONE_REQUIRED",
      });
    }

    await createAdminAuthenticatorLoginChallenge(user);

    return res.status(200).json({
      success: true,
      message: "Admin password verified. Enter your authenticator code.",
      data: {
        requiresOtp: true,
        twoFactorMethod: "authenticator",
        availableTwoFactorMethods: enabledMethods,
        email: user.email,
        phone: user.phone,
        maskedPhone: "",
        expiresInMinutes: ADMIN_OTP_EXPIRY_MINUTES,
      },
    });
  }

  if (!isValidIndianPhone(user.phone)) {
    throw new ApiError(
      403,
      "A verified admin mobile number is required because SMS 2FA is enabled.",
      { code: "ADMIN_PHONE_REQUIRED" }
    );
  }

  const otpMeta = await createAndSendAdminOtp(user);

  res.status(200).json({
    success: true,
    message: "Admin password verified. Enter the OTP sent to your mobile number.",
    data: {
      requiresOtp: true,
      twoFactorMethod: "sms",
      availableTwoFactorMethods: enabledMethods,
      phone: user.phone,
      email: user.email,
      maskedPhone: `******${String(user.phone).slice(-4)}`,
      expiresInMinutes: ADMIN_OTP_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
});

export const verifyAdminLoginOtp = asyncHandler(async (req, res) => {
  const twoFactorMethod =
    req.body?.twoFactorMethod === "authenticator" ? "authenticator" : "sms";
  const email = sanitizeEmail(req.body?.email);
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
  const otp = sanitizeOtp(req.body?.otp);

  if (!isValidOtp(otp)) {
    throw new ApiError(400, "Enter the 6-digit admin verification code.");
  }

  if (twoFactorMethod === "authenticator") {
    if (!isValidEmail(email) || !isValidIndianPhone(phone)) {
      throw new ApiError(400, "Admin login challenge is missing. Please start login again.");
    }

    const otpRecord = await AuthOtp.findOne({ phone, purpose: "login" }).select(
      "+otpHash"
    );

    if (!otpRecord) {
      throw new ApiError(400, "Admin login challenge expired. Please start login again.");
    }

    if (otpRecord.otpExpiresAt < new Date()) {
      await AuthOtp.deleteOne({ _id: otpRecord._id });
      throw new ApiError(400, "Admin login challenge expired. Please start login again.");
    }

    if (otpRecord.attempts >= 5) {
      await AuthOtp.deleteOne({ _id: otpRecord._id });
      throw new ApiError(429, "Too many wrong attempts. Please start login again.");
    }

    const user = await User.findOne({
      _id: otpRecord.user,
      email,
      phone,
      role: "admin",
      status: "active",
      adminTwoFactorEnabled: true,
    }).select("+tokenVersion +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret");

    if (
      !user ||
      !getAdminEnabledTwoFactorMethods(user).includes("authenticator") ||
      !verifyTotp(user.adminTotpSecret, otp)
    ) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      throw new ApiError(401, "That authenticator code is incorrect. Please try again.");
    }

    await AuthOtp.deleteOne({ _id: otpRecord._id });
    issueAdminSession(res, user);

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      data: {
        admin: await buildAdminPayloadWithAccess(user),
      },
    });
  }

  if (!isValidIndianPhone(phone)) {
    throw new ApiError(400, "Enter the admin mobile number and 6-digit OTP.");
  }

  const otpRecord = await AuthOtp.findOne({ phone, purpose: "login" }).select(
    "+otpHash"
  );

  if (!otpRecord) {
    throw new ApiError(400, "No admin OTP found. Please request a new OTP.");
  }

  if (otpRecord.otpExpiresAt < new Date()) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(400, "Admin OTP expired. Please request a new OTP.");
  }

  if (otpRecord.attempts >= 5) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(429, "Too many wrong attempts. Please request OTP again.");
  }

  const user = await User.findOne({
    _id: otpRecord.user,
    phone,
    role: "admin",
    status: "active",
  }).select("+tokenVersion +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods");

  if (!user || !getAdminEnabledTwoFactorMethods(user).includes("sms")) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(401, "Admin account is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  const submittedHash = hashOtp(phone, otp);
  if (!isMatchingOtpHash(otpRecord.otpHash, submittedHash)) {
    otpRecord.attempts += 1;
    await otpRecord.save();
    throw new ApiError(401, "That admin OTP is incorrect. Please try again.");
  }

  await AuthOtp.deleteOne({ _id: otpRecord._id });

  issueAdminSession(res, user);

  res.status(200).json({
    success: true,
    message: "Admin login successful.",
    data: {
      admin: await buildAdminPayloadWithAccess(user),
    },
  });
});

export const getAdminMe = asyncHandler(async (req, res) => {
  const admin =
    (await User.findOne({
      _id: req.user._id,
      role: "admin",
      status: "active",
    })
      .select("+adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret")
      .lean()) || req.user;

  const payload = await buildAdminPayloadWithAccess(admin);
  payload.hasPasskey = Boolean(
    await AdminPasskey.exists({ user: admin._id || req.user._id, status: "active" })
  );

  res.status(200).json({
    success: true,
    data: {
      admin: payload,
    },
  });
});

export const extendAdminSession = asyncHandler(async (req, res) => {
  const now = Date.now();
  const lastActivityAt = Number(req.body?.lastActivityAt || 0);
  if (!Number.isFinite(lastActivityAt) || lastActivityAt < now - 2 * 60 * 1000 || lastActivityAt > now + 30 * 1000) {
    throw new ApiError(400, "Recent admin activity is required to extend this session.", {
      code: "ADMIN_ACTIVITY_REQUIRED",
    });
  }

  const sessionStartedAt = Number(req.adminSession?.sessionStartedAt || 0);
  const absoluteExpiresAt = sessionStartedAt * 1000 + ADMIN_SESSION_ABSOLUTE_MAX_AGE_MS;
  const remainingAbsoluteMs = absoluteExpiresAt - now;
  if (!sessionStartedAt || remainingAbsoluteMs <= 0) {
    clearAdminAccessCookie(res);
    throw new ApiError(401, "Your admin work session has ended. Please sign in again.", {
      code: "ADMIN_SESSION_ABSOLUTE_EXPIRED",
    });
  }

  const nextMaxAgeMs = Math.min(ADMIN_SESSION_IDLE_TIMEOUT_MS, remainingAbsoluteMs);
  issueAdminSession(res, req.user, { sessionStartedAt, maxAgeMs: nextMaxAgeMs });

  res.status(200).json({
    success: true,
    data: {
      idleTimeoutMinutes: Math.round(ADMIN_SESSION_IDLE_TIMEOUT_MS / 60_000),
      expiresAt: new Date(now + nextMaxAgeMs).toISOString(),
      absoluteExpiresAt: new Date(absoluteExpiresAt).toISOString(),
    },
  });
});

export const startAdminAuthenticatorSetup = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  }).select("+adminTotpSecret");

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  const secret = generateBase32Secret();
  user.adminTotpSecret = secret;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Scan this secret in Google Authenticator and verify the code.",
    data: {
      secret,
      otpauthUrl: buildTotpUri({ email: user.email, secret }),
    },
  });
});

export const verifyAdminAuthenticatorSetup = asyncHandler(async (req, res) => {
  const otp = sanitizeOtp(req.body?.otp);
  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  }).select("+adminTotpSecret +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +tokenVersion");

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  if (!verifyTotp(user.adminTotpSecret, otp)) {
    throw new ApiError(401, "That authenticator code is incorrect. Please try again.");
  }

  const methods = normalizeAdminTwoFactorMethods([
    ...getAdminEnabledTwoFactorMethods(user),
    "authenticator",
  ]);
  user.adminTwoFactorEnabled = true;
  user.adminTwoFactorMethod = methods[0] || "authenticator";
  user.adminTwoFactorMethods = methods;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Authenticator 2FA enabled.",
    data: { admin: buildAdminPayload(user) },
  });
});

export const updateAdminTwoFactorPreference = asyncHandler(async (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  const requestedMethods = normalizeAdminTwoFactorMethods(
    Array.isArray(req.body?.methods)
      ? req.body.methods
      : req.body?.method
        ? [req.body.method]
        : []
  );

  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  }).select("+adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret");

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  if (!enabled) {
    // Legacy regression marker: Admin 2FA is mandatory.
    user.adminTwoFactorEnabled = false;
    user.adminTwoFactorMethods = [];
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Admin 2FA disabled.",
      data: { admin: buildAdminPayload(user) },
    });
  }

  if (!requestedMethods.length) {
    throw new ApiError(400, "Choose at least one admin 2FA method.");
  }

  if (requestedMethods.includes("sms") && !isValidIndianPhone(user.phone)) {
    throw new ApiError(400, "Add a valid admin mobile number before enabling SMS 2FA.");
  }

  if (requestedMethods.includes("authenticator") && !user.adminTotpSecret) {
    throw new ApiError(400, "Set up authenticator app before enabling authenticator 2FA.");
  }

  if (requestedMethods.includes("passkey")) {
    const hasPasskey = await AdminPasskey.exists({ user: user._id, status: "active" });
    if (!hasPasskey) {
      throw new ApiError(400, "Set up a passkey before enabling passkey 2FA.");
    }
  }

  user.adminTwoFactorEnabled = true;
  user.adminTwoFactorMethods = requestedMethods;
  user.adminTwoFactorMethod = requestedMethods[0] || "sms";
  await user.save();

  res.status(200).json({
    success: true,
    message: "Admin 2FA settings updated.",
    data: { admin: buildAdminPayload(user) },
  });
});

export const startAdminPasskeyRegistration = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  });

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  const existingPasskeys = await AdminPasskey.find({
    user: user._id,
    status: "active",
  }).select("credentialId transports");

  const options = await generateRegistrationOptions({
    rpName: "KitchenJobs Admin",
    rpID: getPasskeyRpId(),
    userID: Buffer.from(String(user._id)),
    userName: user.email,
    userDisplayName: user.name || user.email,
    attestationType: "none",
    excludeCredentials: existingPasskeys.map((passkey) => ({
      id: passkey.credentialId,
      transports: passkey.transports || [],
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "required",
    },
  });

  await AdminPasskeyChallenge.findOneAndUpdate(
    { user: user._id, purpose: "registration" },
    {
      user: user._id,
      purpose: "registration",
      challenge: options.challenge,
      expiresAt: new Date(Date.now() + ADMIN_PASSKEY_CHALLENGE_MINUTES * 60 * 1000),
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: "Passkey setup started.",
    data: { options },
  });
});

export const verifyAdminPasskeyRegistration = asyncHandler(async (req, res) => {
  const credential = req.body?.credential;
  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  }).select("+adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret");

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  const challengeRecord = await AdminPasskeyChallenge.findOne({
    user: user._id,
    purpose: "registration",
  }).select("+challenge");

  if (!challengeRecord || challengeRecord.expiresAt < new Date()) {
    if (challengeRecord) await AdminPasskeyChallenge.deleteOne({ _id: challengeRecord._id });
    throw new ApiError(400, "Passkey setup expired. Please start again.");
  }

  const verification = await verifyRegistrationResponse({
    response: credential,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: getPasskeyExpectedOrigin(),
    expectedRPID: getPasskeyRpId(),
    requireUserVerification: true,
  });

  if (!verification.verified || !verification.registrationInfo?.credential) {
    throw new ApiError(401, "Passkey verification failed. Please try again.");
  }

  const { credential: registeredCredential, credentialDeviceType, credentialBackedUp } =
    verification.registrationInfo;

  await AdminPasskey.findOneAndUpdate(
    { credentialId: registeredCredential.id },
    {
      user: user._id,
      credentialId: registeredCredential.id,
      publicKey: toBase64Url(registeredCredential.publicKey),
      counter: registeredCredential.counter || 0,
      transports: credential?.response?.transports || [],
      deviceType: credentialDeviceType || "unknown",
      backedUp: Boolean(credentialBackedUp),
      name: req.body?.name ? String(req.body.name).trim().slice(0, 80) : "Admin passkey",
      status: "active",
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  await AdminPasskeyChallenge.deleteOne({ _id: challengeRecord._id });

  const methods = normalizeAdminTwoFactorMethods([
    ...getAdminEnabledTwoFactorMethods(user),
    "passkey",
  ]);
  user.adminTwoFactorEnabled = true;
  user.adminTwoFactorMethod = methods[0] || "passkey";
  user.adminTwoFactorMethods = methods;
  await user.save();

  const adminPayload = buildAdminPayload(user);
  adminPayload.hasPasskey = true;

  res.status(200).json({
    success: true,
    message: "Passkey enabled for admin login.",
    data: { admin: adminPayload },
  });
});

export const verifyAdminLoginPasskey = asyncHandler(async (req, res) => {
  const email = sanitizeEmail(req.body?.email);
  const credential = req.body?.credential;

  if (!isValidEmail(email) || !credential?.id) {
    throw new ApiError(400, "Passkey login challenge is missing. Please start login again.");
  }

  const passkey = await AdminPasskey.findOne({
    credentialId: credential.id,
    status: "active",
  }).select("+publicKey");

  if (!passkey) {
    throw new ApiError(401, "This passkey is not registered for admin access.");
  }

  const user = await User.findOne({
    _id: passkey.user,
    email,
    role: "admin",
    status: "active",
    adminTwoFactorEnabled: true,
  }).select("+tokenVersion +adminTwoFactorEnabled +adminTwoFactorMethod +adminTwoFactorMethods +adminTotpSecret");

  if (!user || !getAdminEnabledTwoFactorMethods(user).includes("passkey")) {
    throw new ApiError(401, "Admin passkey login is not enabled for this account.");
  }

  const challengeRecord = await AdminPasskeyChallenge.findOne({
    user: user._id,
    purpose: "login",
  }).select("+challenge");

  if (!challengeRecord || challengeRecord.expiresAt < new Date()) {
    if (challengeRecord) await AdminPasskeyChallenge.deleteOne({ _id: challengeRecord._id });
    throw new ApiError(400, "Passkey login challenge expired. Please start login again.");
  }

  const verification = await verifyAuthenticationResponse({
    response: credential,
    expectedChallenge: challengeRecord.challenge,
    expectedOrigin: getPasskeyExpectedOrigin(),
    expectedRPID: getPasskeyRpId(),
    credential: {
      id: passkey.credentialId,
      publicKey: fromBase64Url(passkey.publicKey),
      counter: passkey.counter || 0,
      transports: passkey.transports || [],
    },
    requireUserVerification: true,
  });

  if (!verification.verified) {
    throw new ApiError(401, "Passkey verification failed. Please try again.");
  }

  passkey.counter = verification.authenticationInfo?.newCounter || passkey.counter || 0;
  passkey.lastUsedAt = new Date();
  await passkey.save();
  await AdminPasskeyChallenge.deleteOne({ _id: challengeRecord._id });

  issueAdminSession(res, user);

  res.status(200).json({
    success: true,
    message: "Admin login successful.",
    data: { admin: await buildAdminPayloadWithAccess(user) },
  });
});

export const updateAdminMe = asyncHandler(async (req, res) => {
  const name = sanitizeAdminName(req.body?.name);
  const email = sanitizeEmail(req.body?.email);
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);

  if (name.length < 2) {
    throw new ApiError(400, "Enter a valid admin name.");
  }

  if (!isValidEmail(email)) {
    throw new ApiError(400, "Enter a valid admin email address.");
  }

  if (!isValidIndianPhone(phone)) {
    throw new ApiError(400, "Enter a valid 10-digit admin mobile number.");
  }

  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  });

  if (!user) {
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  const emailChanged = user.email !== email;
  const phoneChanged = user.phone !== phone;

  if (!emailChanged && !phoneChanged) {
    user.name = name;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Admin profile updated successfully.",
      data: {
        admin: buildAdminPayload(user),
        requiresVerification: false,
      },
    });
  }

  const existingUser = await User.findOne({
    _id: { $ne: user._id },
    $or: [{ email }, { phone }],
  }).select("_id email phone");

  if (existingUser) {
    throw new ApiError(409, "This email or mobile number is already linked to another account.");
  }

  if (!isValidEmail(user.email) || !isValidIndianPhone(user.phone)) {
    throw new ApiError(
      400,
      "Your current admin email and mobile number must be valid before requesting a change."
    );
  }

  const emailOtp = String(crypto.randomInt(100000, 1000000));
  const phoneOtp = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(
    Date.now() + ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES * 60 * 1000
  );

  await AdminProfileChange.deleteMany({ adminUser: user._id });
  const change = await AdminProfileChange.create({
    adminUser: user._id,
    name,
    currentEmail: user.email,
    currentPhone: user.phone,
    pendingEmail: email,
    pendingPhone: phone,
    emailOtpHash: hashOtp(user.email, emailOtp),
    phoneOtpHash: hashOtp(user.phone, phoneOtp),
    expiresAt,
  });

  await sendEmail({
    to: user.email,
    subject: "Verify your KitchenJobs admin profile change",
    html: adminProfileChangeOtpEmail({
      name: user.name,
      otp: emailOtp,
      expiresInMinutes: ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES,
    }),
    text: `Your KitchenJobs admin profile change OTP is ${emailOtp}. It is valid for ${ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES} minutes.`,
    tags: [{ name: "category", value: "admin_profile_change_otp" }],
  });

  const hasMsg91 = isMsg91OtpConfigured("login");
  if (hasMsg91) {
    await sendOtp(user.phone, phoneOtp, "login");
  } else if (process.env.NODE_ENV === "production") {
    throw new ApiError(503, "Admin SMS OTP delivery is not configured.");
  }

  return res.status(202).json({
    success: true,
    message:
      "Verification OTP sent to your current email and current mobile number.",
    data: {
      admin: buildAdminPayload(user),
      requiresVerification: true,
      changeId: change._id,
      expiresInMinutes: ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES,
      maskedEmail: user.email.replace(/^(.{2}).*(@.*)$/, "$1***$2"),
      maskedPhone: `******${String(user.phone).slice(-4)}`,
      ...(process.env.NODE_ENV !== "production" &&
        process.env.EXPOSE_TEST_OTP === "true" && {
          testEmailOtp: emailOtp,
          testPhoneOtp: phoneOtp,
        }),
    },
  });
});

export const verifyAdminProfileChange = asyncHandler(async (req, res) => {
  const changeId = String(req.body?.changeId || "").trim();
  const emailOtp = sanitizeOtp(req.body?.emailOtp);
  const phoneOtp = sanitizeOtp(req.body?.phoneOtp);

  if (!changeId || !isValidOtp(emailOtp) || !isValidOtp(phoneOtp)) {
    throw new ApiError(400, "Enter both 6-digit OTPs to verify this change.");
  }

  const change = await AdminProfileChange.findOne({
    _id: changeId,
    adminUser: req.user._id,
  }).select("+emailOtpHash +phoneOtpHash");

  if (!change) {
    throw new ApiError(404, "Profile change request expired or not found.");
  }

  if (change.expiresAt < new Date()) {
    await AdminProfileChange.deleteOne({ _id: change._id });
    throw new ApiError(400, "Profile change OTP expired. Please request again.");
  }

  if (change.attempts >= 5) {
    await AdminProfileChange.deleteOne({ _id: change._id });
    throw new ApiError(429, "Too many wrong attempts. Please request OTP again.");
  }

  const emailHash = hashOtp(change.currentEmail, emailOtp);
  const phoneHash = hashOtp(change.currentPhone, phoneOtp);

  if (
    !isMatchingOtpHash(change.emailOtpHash, emailHash) ||
    !isMatchingOtpHash(change.phoneOtpHash, phoneHash)
  ) {
    change.attempts += 1;
    await change.save();
    throw new ApiError(401, "One or both OTPs are incorrect. Please try again.");
  }

  const duplicate = await User.findOne({
    _id: { $ne: req.user._id },
    $or: [{ email: change.pendingEmail }, { phone: change.pendingPhone }],
  }).select("_id");

  if (duplicate) {
    await AdminProfileChange.deleteOne({ _id: change._id });
    throw new ApiError(409, "This email or mobile number is now linked to another account.");
  }

  const user = await User.findOne({
    _id: req.user._id,
    role: "admin",
    status: "active",
  }).select("+tokenVersion");

  if (!user) {
    await AdminProfileChange.deleteOne({ _id: change._id });
    throw new ApiError(401, "Admin session is no longer active.", {
      code: "ADMIN_SESSION_INVALID",
    });
  }

  user.name = change.name || user.name;
  user.email = change.pendingEmail;
  user.phone = change.pendingPhone;
  user.isEmailVerified = true;
  user.isPhoneVerified = true;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await AdminProfileChange.deleteOne({ _id: change._id });

  res.status(200).json({
    success: true,
    message: "Admin email and mobile number updated successfully. Please sign in again.",
    data: {
      admin: buildAdminPayload(user),
      requiresRelogin: true,
    },
  });
});

export const adminLogout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  clearAdminAccessCookie(res);
  clearCsrfCookie(res);

  res.status(200).json({
    success: true,
    message: "Admin logged out successfully.",
  });
});
