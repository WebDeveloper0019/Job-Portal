import crypto from "crypto";
import User from "../models/user.model.js";
import AuthOtp from "../models/authOtp.model.js";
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

const ADMIN_OTP_EXPIRY_MINUTES = Number(
  process.env.ADMIN_LOGIN_OTP_EXPIRY_MINUTES || 5
);
const ADMIN_PROFILE_CHANGE_EXPIRY_MINUTES = Number(
  process.env.ADMIN_PROFILE_CHANGE_OTP_EXPIRY_MINUTES || 10
);
const ADMIN_PASSWORD_RESET_EXPIRY_MINUTES = Number(
  process.env.ADMIN_PASSWORD_RESET_OTP_EXPIRY_MINUTES || 10
);

const buildAdminPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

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
    <p>This OTP is valid for ${expiresInMinutes} minutes. If you did not request this change, contact the main Administrative admin immediately.</p>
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

  if (!isValidEmail(email)) {
    throw new ApiError(400, "Enter a valid admin email address.");
  }

  if (!password || password.length < 8 || password.length > 72) {
    throw new ApiError(400, "Password must be 8 to 72 characters long.");
  }

  const user = await User.findOne({ email, role: "admin" }).select(
    "+password +tokenVersion"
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

  if (!isValidIndianPhone(user.phone)) {
    throw new ApiError(
      403,
      "A verified admin mobile number is required before signing in.",
      { code: "ADMIN_PHONE_REQUIRED" }
    );
  }

  const otpMeta = await createAndSendAdminOtp(user);

  res.status(200).json({
    success: true,
    message: "Admin password verified. Enter the OTP sent to your mobile number.",
    data: {
      requiresOtp: true,
      phone: user.phone,
      maskedPhone: `******${String(user.phone).slice(-4)}`,
      expiresInMinutes: ADMIN_OTP_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
});

export const verifyAdminLoginOtp = asyncHandler(async (req, res) => {
  const phone = String(req.body?.phone || "").replace(/\D/g, "").slice(-10);
  const otp = sanitizeOtp(req.body?.otp);

  if (!isValidIndianPhone(phone) || !isValidOtp(otp)) {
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
  }).select("+tokenVersion");

  if (!user) {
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

  const accessToken = generateAdminAccessToken(user);
  setAdminAccessCookie(res, accessToken);

  res.status(200).json({
    success: true,
    message: "Admin login successful.",
    data: {
      admin: buildAdminPayload(user),
    },
  });
});

export const getAdminMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      admin: buildAdminPayload(req.user),
    },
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
