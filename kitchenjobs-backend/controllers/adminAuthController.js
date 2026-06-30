import crypto from "crypto";
import User from "../models/user.model.js";
import AuthOtp from "../models/authOtp.model.js";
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
  sanitizeEmail,
  sanitizeOtp,
} from "../utils/sanitizeAuthInput.js";
import { hashPassword } from "../utils/passwordSecurity.js";
import { isMsg91OtpConfigured, sendOtp } from "../utils/msg91.js";

const ADMIN_OTP_EXPIRY_MINUTES = Number(
  process.env.ADMIN_LOGIN_OTP_EXPIRY_MINUTES || 5
);

const buildAdminPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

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

export const adminLogout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  clearAdminAccessCookie(res);
  clearCsrfCookie(res);

  res.status(200).json({
    success: true,
    message: "Admin logged out successfully.",
  });
});
