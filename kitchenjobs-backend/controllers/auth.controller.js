import crypto from "crypto";
import axios from "axios";
import { OAuth2Client } from "google-auth-library";
import User from "../models/user.model.js";
import Recruiter from "../models/Recruiter.js";
import Company from "../models/Company.js";
import CompanyMembership from "../models/CompanyMembership.js";
import CompanyLocation from "../models/CompanyLocation.js";
import AuthOtp from "../models/authOtp.model.js";
import RefreshSession from "../models/RefreshSession.js";
import { generateAccessToken } from "../utils/generateToken.js";
import {
  deleteExistingPendingRegistrations,
  deletePendingRegistration,
  getPendingRegistrationByPhone,
  incrementPendingRegistrationAttempts,
  savePendingRegistration,
} from "../utils/pendingRegistrationStore.js";
import {
  isValidEmail,
  isValidIndianPhone,
  isValidName,
  isValidOtp,
  isStrongEnoughPassword,
  sanitizeEmail,
  sanitizeLoginInput,
  sanitizeName,
  sanitizeOtpInput,
  sanitizeRegistrationInput,
  sanitizeRole,
} from "../utils/sanitizeAuthInput.js";
import {
  clearAccessCookie,
  clearRefreshCookie,
  refreshCookieName,
  setAccessCookie,
  setRefreshCookie,
} from "../utils/authCookies.js";
import { clearCsrfCookie, setCsrfCookie } from "../utils/csrfToken.js";
import { getVerifiedRequestIp } from "../middlewares/verifiedProxyIp.js";
import { isMsg91OtpConfigured, sendOtp } from "../utils/msg91.js";
import { hashPassword, verifyPassword } from "../utils/passwordSecurity.js";
import { sendEmail, sendEmailSafely } from "../utils/sendEmail.js";
import { welcomeEmail } from "../utils/emailTemplates.js";
import { syncCompanyFromRecruiter } from "../utils/companyWorkspace.js";
import {
  createRefreshSession,
  hashRefreshToken,
  rotateRefreshSession,
  revokeRefreshFamily,
  revokeUserRefreshSessions,
} from "../utils/refreshSessions.js";
import { resolveDeletionOnAuthentication } from "../utils/accountDeletion.js";
import { syncRecruiterOnboardingStatus } from "../utils/recruiterOnboarding.js";

const PUBLIC_ROLES = ["candidate", "recruiter"];
const OTP_EXPIRY_MINUTES = Number(process.env.REGISTRATION_OTP_EXPIRY_MINUTES || 5);
const GOOGLE_TEMPORARY_PASSWORD_DAYS = Math.max(
  1,
  Math.min(7, Number(process.env.GOOGLE_TEMPORARY_PASSWORD_DAYS || 3))
);
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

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

const getOtpPurposeLabel = (purpose) =>
  purpose === "reset_password"
    ? "password reset"
    : purpose === "phone_verification"
      ? "phone verification"
      : "login";

const createAndSendAuthOtp = async ({ user, phone, purpose }) => {
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(phone, otp);
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await AuthOtp.findOneAndUpdate(
    { purpose, phone },
    {
      purpose,
      phone,
      user: user._id,
      otpHash,
      otpExpiresAt,
      attempts: 0,
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  const hasMsg91 = isMsg91OtpConfigured(purpose);

  if (hasMsg91) {
    await sendOtp(phone, otp, purpose);
  } else if (process.env.NODE_ENV === "production") {
    throw new Error(
      `MSG91 ${getOtpPurposeLabel(purpose)} OTP delivery is not configured.`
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

const findActiveUserByPhone = async ({ phone, role, includePassword = false }) => {
  const query = { phone };
  if (role) query.role = role;

  const selectFields = includePassword ? "+password +tokenVersion" : "+tokenVersion";
  return User.findOne(query).select(selectFields);
};

const verifyAuthOtpRecord = async ({ phone, otp, purpose }) => {
  const otpRecord = await AuthOtp.findOne({ phone, purpose }).select("+otpHash");

  if (!otpRecord) {
    return {
      status: 404,
      payload: {
        success: false,
        message: "No verification code found. Please request a new OTP.",
      },
    };
  }

  if (otpRecord.otpExpiresAt < new Date()) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    return {
      status: 410,
      payload: {
        success: false,
        message: "OTP expired. Please request a new OTP.",
      },
    };
  }

  if (otpRecord.attempts >= 5) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    return {
      status: 429,
      payload: {
        success: false,
        message: "Too many wrong attempts. Please request OTP again.",
      },
    };
  }

  const isOtpValid = isMatchingOtpHash(otpRecord.otpHash, hashOtp(phone, otp));

  if (!isOtpValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();

    return {
      status: 401,
      payload: {
        success: false,
        code: "OTP_INCORRECT",
        message: "That verification code is incorrect. Please check it and try again.",
      },
    };
  }

  return { otpRecord };
};

const buildUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar || (user.avatarKey ? "/api/v1/candidate/avatar" : ""),
  authProvider: user.authProvider,
  hasLocalPassword: Boolean(
    user.hasLocalPassword ||
    user.authProvider === "local" ||
    user.consents?.registrationSource === "phone_otp"
  ),
  isPhoneVerified: Boolean(user.isPhoneVerified),
  isEmailVerified: Boolean(user.isEmailVerified),
  emailOtpVerified: Boolean(user.emailOtpVerified),
});

const createAndSendEmailVerificationOtp = async (user, targetEmail = user.email) => {
  const email = sanitizeEmail(targetEmail);
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashOtp(email, otp);
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await AuthOtp.findOneAndUpdate(
    { purpose: "email_verification", email },
    { $set: { purpose: "email_verification", email, user: user._id, otpHash, otpExpiresAt, attempts: 0 }, $unset: { phone: 1 } },
    { upsert: true, setDefaultsOnInsert: true }
  );

  await sendEmail({
    to: email,
    subject: `${otp} is your KitchenJobs email verification code`,
    text: `Your KitchenJobs email verification code is ${otp}. It expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share this code.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px"><h2 style="color:#111827">Verify your email</h2><p style="color:#4b5563">Enter this code in KitchenJobs to verify your email address:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;color:#f97316">${otp}</p><p style="color:#6b7280">This code expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone.</p></div>`,
    tags: [{ name: "category", value: "email_verification" }],
    idempotencyKey: `email-verification-${user._id}-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 12)}-${Math.floor(Date.now() / 30000)}`,
  });

  return process.env.NODE_ENV !== "production" && process.env.EXPOSE_TEST_OTP === "true" ? { testOtp: otp } : {};
};


const issuePublicAuthSession = async ({ req, res, user }) => {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken } = await createRefreshSession({ user, req });

  setAccessCookie(res, accessToken);
  setRefreshCookie(res, refreshToken);
};

const prepareAndIssuePublicAuthSession = async ({ req, res, user }) => {
  const deletionState = await resolveDeletionOnAuthentication(user);
  if (deletionState === "deleted") {
    res.status(403).json({
      success: false,
      code: "ACCOUNT_DELETION_COMPLETED",
      message: "This account has reached its deletion date and is no longer available.",
    });
    return false;
  }
  await issuePublicAuthSession({ req, res, user });
  return true;
};

const roleLabel = (role) => (role === "recruiter" ? "recruiter" : "candidate");

const buildWrongPortalMessage = (actualRole) =>
  `This account is registered as a ${roleLabel(
    actualRole
  )}. Please use the ${roleLabel(actualRole)} login page.`;

const verifyGoogleIdToken = async (idToken) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error("GOOGLE_CLIENT_ID is missing in .env");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  return ticket.getPayload();
};

const verifyGoogleAccessToken = async (accessToken) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error("GOOGLE_CLIENT_ID is missing in .env");
  }

  const tokenInfoResponse = await axios.get(
    "https://oauth2.googleapis.com/tokeninfo",
    {
      params: { access_token: accessToken },
      timeout: 8000,
    }
  );

  const tokenInfo = tokenInfoResponse.data;

  const tokenAudience =
    tokenInfo.audience || tokenInfo.aud || tokenInfo.issued_to;

  if (tokenAudience !== process.env.GOOGLE_CLIENT_ID) {
    throw new Error("Google token audience mismatch.");
  }

  const userInfoResponse = await axios.get(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      timeout: 8000,
    }
  );

  const googleUser = userInfoResponse.data;

  return {
    sub: googleUser.sub,
    email: googleUser.email,
    email_verified:
      googleUser.email_verified === true ||
      googleUser.email_verified === "true" ||
      tokenInfo.email_verified === true ||
      tokenInfo.email_verified === "true",
    name: googleUser.name,
    picture: googleUser.picture,
  };
};

const verifyGoogleAuthorizationCode = async ({ authorizationCode, redirectUri }) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const expectedRedirectUri = `${String(process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "")}/auth/google/callback`;

  if (!clientId || !clientSecret) {
    throw new Error("Google redirect sign-in is not configured.");
  }
  if (!authorizationCode || redirectUri !== expectedRedirectUri) {
    throw new Error("Invalid Google redirect request.");
  }

  const codeClient = new OAuth2Client(clientId, clientSecret, expectedRedirectUri);
  const { tokens } = await codeClient.getToken({
    code: authorizationCode,
    redirect_uri: expectedRedirectUri,
  });

  if (tokens.id_token) return verifyGoogleIdToken(tokens.id_token);
  if (tokens.access_token) return verifyGoogleAccessToken(tokens.access_token);
  throw new Error("Google did not return a usable sign-in token.");
};

const verifyGoogleCredential = async ({ idToken, accessToken, authorizationCode, redirectUri }) => {
  if (idToken) return verifyGoogleIdToken(idToken);
  if (accessToken) return verifyGoogleAccessToken(accessToken);
  if (authorizationCode) {
    return verifyGoogleAuthorizationCode({ authorizationCode, redirectUri });
  }
  throw new Error("Google token is required.");
};

const TERMS_POLICY_VERSION = process.env.TERMS_POLICY_VERSION || "2026-07-15";
const CONTACT_CONSENT_VERSION = process.env.CONTACT_CONSENT_VERSION || "2026-07-15";
const JOB_ALERT_CONSENT_VERSION = process.env.JOB_ALERT_CONSENT_VERSION || "2026-07-15";
const buildRegistrationConsents = (req, source) => {
  const now = new Date();
  const termsAccepted = req.body?.termsAccepted === true;
  const contactAccepted = req.body?.contactConsent === true;
  const alertsAccepted = req.body?.jobAlertsNewsletterConsent === true;
  const decision = (accepted, policyVersion) => ({ accepted, decidedAt: now, acceptedAt: accepted ? now : undefined, policyVersion });
  return {
    terms: decision(termsAccepted, TERMS_POLICY_VERSION),
    contactByPhoneAndEmail: decision(contactAccepted, CONTACT_CONSENT_VERSION),
    jobAlertsAndNewsletter: decision(alertsAccepted, JOB_ALERT_CONSENT_VERSION),
    registrationSource: source,
    recordedAt: now,
    ipAddress: getVerifiedRequestIp(req),
    userAgent: String(req.get("user-agent") || "").slice(0, 500),
  };
};

export const register = async (req, res) => {
  return res.status(400).json({
    success: false,
    message: "Use /api/v1/auth/register/send-otp before creating an account.",
  });
};

export const sendRegistrationOtp = async (req, res) => {
  const { name, companyName, email, phone, password, role } = sanitizeRegistrationInput(
    req.body
  );
  const consents = buildRegistrationConsents(req, "phone_otp");

  if (!consents.terms.accepted) {
    return res.status(400).json({ success: false, code: "TERMS_CONSENT_REQUIRED", message: "You must accept the Terms and Conditions to create an account.", fieldErrors: { termsAccepted: "Accept the Terms and Conditions to continue." } });
  }

  if (!name || !email || !phone || !password || !role) {
    return res.status(400).json({
      success: false,
      code: "REGISTRATION_FIELDS_REQUIRED",
      message: "Please complete all required registration fields.",
    });
  }

  if (!PUBLIC_ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: "Role must be candidate or recruiter.",
    });
  }

  if (role === "recruiter" && (!companyName || companyName.length < 2)) {
    return res.status(400).json({
      success: false,
      code: "COMPANY_NAME_REQUIRED",
      message: "Enter the business or company name used for hiring.",
      fieldErrors: { companyName: "Business or company name is required." },
    });
  }

  if (!isValidName(name)) {
    return res.status(400).json({
      success: false,
      message:
        "Name must be 2 to 80 characters and can contain letters, spaces, apostrophes, dots and hyphens only.",
    });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email address.",
    });
  }

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number starting with 6, 7, 8 or 9.",
    });
  }

  if (!isStrongEnoughPassword(password)) {
    return res.status(400).json({
      success: false,
      message:
        "Password must be 8 to 72 characters and include uppercase, lowercase, number and special character.",
    });
  }

  const existingUser = await User.findOne({
    $or: [{ email }, { phone }],
  });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      code: "ACCOUNT_ALREADY_EXISTS",
      message:
        "An account already exists with this email or mobile number. Try signing in instead.",
    });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const passwordHash = await hashPassword(password);
  const otpHash = hashOtp(phone, otp);
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await deleteExistingPendingRegistrations({
    email,
    phone,
  });

  await savePendingRegistration({
    name,
    companyName: role === "recruiter" ? companyName : undefined,
    email,
    phone,
    passwordHash,
    role,
    otpHash,
    otpExpiresAt,
    consents,
  }, OTP_EXPIRY_MINUTES * 60);

  const hasMsg91 = isMsg91OtpConfigured("registration");

  if (hasMsg91) {
    await sendOtp(phone, otp, "registration");
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("MSG91 OTP delivery is not configured.");
  }

  return res.status(200).json({
    success: true,
    message: "Registration OTP sent successfully.",
    data: {
      phone,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      provider: hasMsg91 ? "msg91" : "development",
      ...(process.env.NODE_ENV !== "production" &&
        process.env.EXPOSE_TEST_OTP === "true" && {
        testOtp: otp,
      }),
    },
  });
};

export const verifyRegistrationOtp = async (req, res) => {
  const { phone, otp } = sanitizeOtpInput(req.body);

  if (!phone || !otp) {
    return res.status(400).json({
      success: false,
      code: "OTP_FIELDS_REQUIRED",
      message: "Enter your mobile number and the 6-digit verification code.",
    });
  }

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  if (!isValidOtp(otp)) {
    return res.status(400).json({
      success: false,
      message: "OTP must be exactly 6 digits.",
    });
  }

  const pendingRegistration = await getPendingRegistrationByPhone(phone);

  if (!pendingRegistration) {
    return res.status(404).json({
      success: false,
      message: "No pending registration found. Please request OTP again.",
    });
  }

  if (pendingRegistration.otpExpiresAt < new Date()) {
    await deletePendingRegistration({
      id: pendingRegistration._id,
      email: pendingRegistration.email,
      phone: pendingRegistration.phone,
    });
    return res.status(410).json({
      success: false,
      message: "OTP expired. Please request a new OTP.",
    });
  }

  if (pendingRegistration.attempts >= 5) {
    await deletePendingRegistration({
      id: pendingRegistration._id,
      email: pendingRegistration.email,
      phone: pendingRegistration.phone,
    });
    return res.status(429).json({
      success: false,
      message: "Too many wrong attempts. Please request OTP again.",
    });
  }

  const isOtpValid = isMatchingOtpHash(
    pendingRegistration.otpHash,
    hashOtp(phone, otp)
  );

  if (!isOtpValid) {
    await incrementPendingRegistrationAttempts(pendingRegistration);

    return res.status(401).json({
      success: false,
      code: "OTP_INCORRECT",
      message: "That verification code is incorrect. Please check it and try again.",
    });
  }

  const existingUser = await User.findOne({
    $or: [
      { email: pendingRegistration.email },
      { phone: pendingRegistration.phone },
    ],
  });

  if (existingUser) {
    await deletePendingRegistration({
      id: pendingRegistration._id,
      email: pendingRegistration.email,
      phone: pendingRegistration.phone,
    });
    return res.status(409).json({
      success: false,
      code: "ACCOUNT_ALREADY_EXISTS",
      message:
        "An account already exists with this email or mobile number. Try signing in instead.",
    });
  }

  const user = await User.create({
    name: pendingRegistration.name,
    email: pendingRegistration.email,
    phone: pendingRegistration.phone,
    password: pendingRegistration.passwordHash,
    passwordAlreadyHashed: true,
    hasLocalPassword: true,
    role: pendingRegistration.role,
    isPhoneVerified: true,
    consents: pendingRegistration.consents,
  });

  if (user.role === "recruiter") {
    let recruiter;
    try {
      recruiter = await Recruiter.create({
        user: user._id,
        companyName: pendingRegistration.companyName,
        contactPerson: {
          name: user.name,
          email: user.email,
          phone: user.phone,
        },
      });
      await syncCompanyFromRecruiter(recruiter, user);
    } catch (error) {
      if (recruiter?.company) {
        await CompanyLocation.deleteMany({ company: recruiter.company });
        await CompanyMembership.deleteMany({ company: recruiter.company });
        await Company.deleteOne({ _id: recruiter.company });
      }
      await Recruiter.deleteOne({ user: user._id });
      await User.deleteOne({ _id: user._id });
      throw error;
    }
  }

  await deletePendingRegistration({
    id: pendingRegistration._id,
    email: pendingRegistration.email,
    phone: pendingRegistration.phone,
  });

  if (!(await prepareAndIssuePublicAuthSession({ req, res, user }))) return;

  const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
  await sendEmailSafely(
    {
      to: user.email,
      subject: "Welcome to KitchenJobs",
      html: welcomeEmail({
        name: user.name,
        role: user.role,
        dashboardUrl: clientUrl
          ? `${clientUrl}/${user.role}/dashboard`
          : undefined,
      }),
      tags: [{ name: "category", value: "welcome" }],
    },
    "welcome email"
  );

  return res.status(201).json({
    success: true,
    message: "Registration completed successfully.",
    data: {
      user: buildUserPayload(user),
    },
  });
};

export const sendLoginOtp = async (req, res) => {
  return res.status(410).json({
    success: false,
    code: "LOGIN_PASSWORD_REQUIRED",
    message: "Enter your email and password first. Login OTP is sent after password verification.",
  });
};

export const verifyLoginOtp = async (req, res) => {
  const { phone, otp } = sanitizeOtpInput(req.body);
  const role = sanitizeRole(req.body?.role);

  if (!phone || !otp) {
    return res.status(400).json({
      success: false,
      code: "OTP_FIELDS_REQUIRED",
      message: "Enter your mobile number and the 6-digit verification code.",
    });
  }

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  if (!isValidOtp(otp)) {
    return res.status(400).json({
      success: false,
      message: "OTP must be exactly 6 digits.",
    });
  }

  if (req.body?.role && !role) {
    return res.status(400).json({
      success: false,
      message: "Role must be candidate or recruiter.",
    });
  }

  const verified = await verifyAuthOtpRecord({
    phone,
    otp,
    purpose: "login",
  });

  if (verified.payload) {
    return res.status(verified.status).json(verified.payload);
  }

  const user = await findActiveUserByPhone({ phone, role });

  if (!user || user.status !== "active") {
    await AuthOtp.deleteOne({ _id: verified.otpRecord._id });
    return res.status(401).json({
      success: false,
      code: "ACCOUNT_UNAVAILABLE",
      message: "This account is no longer available. Please contact KitchenJobs support.",
    });
  }

  await AuthOtp.deleteOne({ _id: verified.otpRecord._id });

  if (!(await prepareAndIssuePublicAuthSession({ req, res, user }))) return;

  return res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: {
      user: buildUserPayload(user),
    },
  });
};

export const sendPasswordResetOtp = async (req, res) => {
  const { phone } = sanitizeOtpInput(req.body);

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  const user = await findActiveUserByPhone({ phone });

  if (!user || user.status !== "active") {
    return res.status(404).json({
      success: false,
      code: "ACCOUNT_NOT_FOUND",
      message: "No active account found with this mobile number.",
    });
  }

  const otpMeta = await createAndSendAuthOtp({
    user,
    phone,
    purpose: "reset_password",
  });

  return res.status(200).json({
    success: true,
    message: "Password reset OTP sent successfully.",
    data: {
      phone,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
};

export const resetPasswordWithOtp = async (req, res) => {
  const { phone, otp } = sanitizeOtpInput(req.body);
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!phone || !otp || !password) {
    return res.status(400).json({
      success: false,
      code: "RESET_FIELDS_REQUIRED",
      message: "Enter your mobile number, OTP and new password.",
    });
  }

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  if (!isValidOtp(otp)) {
    return res.status(400).json({
      success: false,
      message: "OTP must be exactly 6 digits.",
    });
  }

  if (!isStrongEnoughPassword(password)) {
    return res.status(400).json({
      success: false,
      message:
        "Password must be 8 to 72 characters and include uppercase, lowercase, number and special character.",
    });
  }

  const verified = await verifyAuthOtpRecord({
    phone,
    otp,
    purpose: "reset_password",
  });

  if (verified.payload) {
    return res.status(verified.status).json(verified.payload);
  }

  const user = await findActiveUserByPhone({
    phone,
    includePassword: true,
  });

  if (!user || user.status !== "active") {
    await AuthOtp.deleteOne({ _id: verified.otpRecord._id });
    return res.status(401).json({
      success: false,
      code: "ACCOUNT_UNAVAILABLE",
      message: "This account is no longer available. Please contact KitchenJobs support.",
    });
  }

  user.password = await hashPassword(password);
  user.passwordAlreadyHashed = true;
  user.hasLocalPassword = true;
  user.temporaryPasswordHash = undefined;
  user.temporaryPasswordExpiresAt = undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await revokeUserRefreshSessions(user._id);

  await AuthOtp.deleteOne({ _id: verified.otpRecord._id });

  return res.status(200).json({
    success: true,
    message: "Password reset successfully. Please sign in with your new password.",
  });
};

export const changePassword = async (req, res) => {
  const currentPassword =
    typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const newPassword =
    typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      code: "PASSWORD_FIELDS_REQUIRED",
      message: "Enter your current password and a new password.",
    });
  }

  if (!isStrongEnoughPassword(newPassword)) {
    return res.status(400).json({
      success: false,
      code: "PASSWORD_TOO_WEAK",
      message:
        "Password must be 8 to 72 characters and include uppercase, lowercase, number and special character.",
    });
  }

  const user = await User.findById(req.user._id).select(
    "+password +passwordAlreadyHashed +tokenVersion"
  );

  if (!user || user.status !== "active") {
    return res.status(401).json({
      success: false,
      code: "ACCOUNT_UNAVAILABLE",
      message: "This account is no longer available. Please contact KitchenJobs support.",
    });
  }

  const hasUserManagedPassword = Boolean(
    user.hasLocalPassword ||
    user.authProvider === "local" ||
    user.consents?.registrationSource === "phone_otp"
  );
  if (user.authProvider === "google" && !hasUserManagedPassword) {
    return res.status(409).json({
      success: false,
      code: "PASSWORD_CHANGE_REQUIRES_OTP",
      message: "Use mobile OTP verification to set a new password for this account.",
    });
  }

  const currentPasswordResult = await user.comparePassword(currentPassword);
  if (!currentPasswordResult.valid) {
    return res.status(401).json({
      success: false,
      code: "CURRENT_PASSWORD_INCORRECT",
      message: "Your current password is incorrect.",
    });
  }

  const reusedPasswordResult = await user.comparePassword(newPassword);
  if (reusedPasswordResult.valid) {
    return res.status(400).json({
      success: false,
      code: "PASSWORD_REUSE_NOT_ALLOWED",
      message: "Your new password must be different from your current password.",
    });
  }

  user.password = await hashPassword(newPassword);
  user.passwordAlreadyHashed = true;
  user.hasLocalPassword = true;
  user.temporaryPasswordHash = undefined;
  user.temporaryPasswordExpiresAt = undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await revokeUserRefreshSessions(user._id);

  clearAccessCookie(res);
  clearRefreshCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: "Password changed successfully. Please sign in again.",
  });
};

export const replaceTemporaryPassword = async (req, res) => {
  const email = sanitizeEmail(req.body?.email);
  const temporaryPassword =
    typeof req.body?.temporaryPassword === "string" ? req.body.temporaryPassword : "";
  const newPassword =
    typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

  if (!isValidEmail(email) || !temporaryPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      code: "TEMPORARY_PASSWORD_FIELDS_REQUIRED",
      message: "Enter your email, temporary password and new password.",
    });
  }

  if (!isStrongEnoughPassword(newPassword)) {
    return res.status(400).json({
      success: false,
      code: "PASSWORD_TOO_WEAK",
      message:
        "Password must be 8 to 72 characters and include uppercase, lowercase, number and special character.",
    });
  }

  const user = await User.findOne({ email }).select(
    "+temporaryPasswordHash +temporaryPasswordExpiresAt +tokenVersion"
  );
  const invalidTemporaryPassword = () => res.status(401).json({
    success: false,
    code: "TEMPORARY_PASSWORD_INVALID",
    message: "The temporary password is invalid or has expired.",
  });

  if (
    !user ||
    user.status !== "active" ||
    !user.temporaryPasswordHash ||
    !user.temporaryPasswordExpiresAt
  ) {
    return invalidTemporaryPassword();
  }

  const temporaryPasswordResult = await verifyPassword(
    temporaryPassword,
    user.temporaryPasswordHash
  );
  if (
    !temporaryPasswordResult.valid ||
    user.temporaryPasswordExpiresAt.getTime() <= Date.now()
  ) {
    return invalidTemporaryPassword();
  }

  const reusedTemporaryPassword = await verifyPassword(
    newPassword,
    user.temporaryPasswordHash
  );
  if (reusedTemporaryPassword.valid) {
    return res.status(400).json({
      success: false,
      code: "PASSWORD_REUSE_NOT_ALLOWED",
      message: "Choose a new password instead of reusing the temporary password.",
    });
  }

  user.password = await hashPassword(newPassword);
  user.passwordAlreadyHashed = true;
  user.hasLocalPassword = true;
  user.temporaryPasswordHash = undefined;
  user.temporaryPasswordExpiresAt = undefined;
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  await revokeUserRefreshSessions(user._id);

  clearAccessCookie(res);
  clearRefreshCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: "Your password was created successfully. Please sign in.",
  });
};

export const sendPhoneVerificationOtp = async (req, res) => {
  const { phone } = sanitizeOtpInput(req.body);

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  const existingUser = await User.findOne({
    phone,
    _id: { $ne: req.user._id },
  });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      code: "PHONE_ALREADY_USED",
      message: "This mobile number is already linked to another KitchenJobs account.",
    });
  }

  const otpMeta = await createAndSendAuthOtp({
    user: req.user,
    phone,
    purpose: "phone_verification",
  });

  return res.status(200).json({
    success: true,
    message: "Phone verification OTP sent successfully.",
    data: {
      phone,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
};

export const sendEmailVerificationOtp = async (req, res) => {
  const user = await User.findById(req.user._id);
  const email = sanitizeEmail(req.body?.email ?? user?.email);
  if (!user || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: "Enter a valid email address." });
  }
  const existingUser = await User.findOne({ email, _id: { $ne: req.user._id } }).select("_id");
  if (existingUser) {
    return res.status(409).json({
      success: false,
      code: "EMAIL_ALREADY_USED",
      message: "This email address is already linked to another KitchenJobs account.",
    });
  }
  const isCurrentEmail = email === String(user.email || "").trim().toLowerCase();
  if (isCurrentEmail && user.emailOtpVerified) {
    return res.status(200).json({ success: true, message: "Your email is already verified.", data: { alreadyVerified: true, user: buildUserPayload(user) } });
  }
  const otpMeta = await createAndSendEmailVerificationOtp(user, email);
  return res.status(200).json({ success: true, message: "Verification code sent to your email.", data: { email, expiresInMinutes: OTP_EXPIRY_MINUTES, ...otpMeta } });
};

export const verifyEmailVerificationOtp = async (req, res) => {
  const otp = String(req.body?.otp || "").replace(/\D/g, "").slice(0, 6);
  if (!isValidOtp(otp)) return res.status(400).json({ success: false, message: "Enter the 6-digit verification code." });

  const user = await User.findById(req.user._id);
  const email = sanitizeEmail(req.body?.email ?? user?.email);
  if (!user || !isValidEmail(email)) return res.status(400).json({ success: false, message: "Enter a valid email address." });
  const otpRecord = await AuthOtp.findOne({ purpose: "email_verification", email }).select("+otpHash");
  if (!otpRecord) return res.status(404).json({ success: false, message: "No verification code found. Request a new code." });
  if (otpRecord.otpExpiresAt < new Date()) { await AuthOtp.deleteOne({ _id: otpRecord._id }); return res.status(410).json({ success: false, message: "Verification code expired. Request a new code." }); }
  if (otpRecord.attempts >= 5) { await AuthOtp.deleteOne({ _id: otpRecord._id }); return res.status(429).json({ success: false, message: "Too many wrong attempts. Request a new code." }); }
  if (String(otpRecord.user) !== String(req.user._id)) { await AuthOtp.deleteOne({ _id: otpRecord._id }); return res.status(403).json({ success: false, message: "This code does not belong to your account." }); }
  if (!isMatchingOtpHash(otpRecord.otpHash, hashOtp(email, otp))) { otpRecord.attempts += 1; await otpRecord.save(); return res.status(401).json({ success: false, code: "OTP_INCORRECT", message: "That verification code is incorrect." }); }

  const existingUser = await User.findOne({ email, _id: { $ne: req.user._id } }).select("_id");
  if (existingUser) {
    await AuthOtp.deleteOne({ _id: otpRecord._id });
    return res.status(409).json({
      success: false,
      code: "EMAIL_ALREADY_USED",
      message: "This email address is already linked to another KitchenJobs account.",
    });
  }

  user.email = email;
  user.isEmailVerified = true;
  user.emailOtpVerified = true;
  await user.save();
  await AuthOtp.deleteOne({ _id: otpRecord._id });
  return res.status(200).json({ success: true, message: "Email verified successfully.", data: { user: buildUserPayload(user) } });
};

export const verifyPhoneVerificationOtp = async (req, res) => {
  const { phone, otp } = sanitizeOtpInput(req.body);

  if (!phone || !otp) {
    return res.status(400).json({
      success: false,
      code: "OTP_FIELDS_REQUIRED",
      message: "Enter your mobile number and the 6-digit verification code.",
    });
  }

  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid Indian mobile number.",
    });
  }

  if (!isValidOtp(otp)) {
    return res.status(400).json({
      success: false,
      message: "OTP must be exactly 6 digits.",
    });
  }

  const verified = await verifyAuthOtpRecord({
    phone,
    otp,
    purpose: "phone_verification",
  });

  if (verified.payload) {
    return res.status(verified.status).json(verified.payload);
  }

  if (String(verified.otpRecord.user) !== String(req.user._id)) {
    await AuthOtp.deleteOne({ _id: verified.otpRecord._id });
    return res.status(403).json({
      success: false,
      code: "ACCESS_DENIED",
      message: "This verification code does not belong to your account.",
    });
  }

  const existingUser = await User.findOne({
    phone,
    _id: { $ne: req.user._id },
  });

  if (existingUser) {
    await AuthOtp.deleteOne({ _id: verified.otpRecord._id });
    return res.status(409).json({
      success: false,
      code: "PHONE_ALREADY_USED",
      message: "This mobile number is already linked to another KitchenJobs account.",
    });
  }

  const user = await User.findById(req.user._id).select("+tokenVersion");
  user.phone = phone;
  user.isPhoneVerified = true;
  await user.save();

  await AuthOtp.deleteOne({ _id: verified.otpRecord._id });

  return res.status(200).json({
    success: true,
    message: "Mobile number verified successfully.",
    data: {
      user: buildUserPayload(user),
    },
  });
};

export const login = async (req, res) => {
  const { email, password, role } = sanitizeLoginInput(req.body);

  if (!isValidEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email address.",
    });
  }

  if (!password || password.length < 8 || password.length > 72) {
    return res.status(400).json({
      success: false,
      message: "Password must be 8 to 72 characters long.",
    });
  }

  const user = await User.findOne({ email }).select("+password +tokenVersion");

  if (!user) {
    return res.status(401).json({
      success: false,
      code: "LOGIN_CREDENTIALS_INVALID",
      message: "The email or password is incorrect. Please try again.",
    });
  }

  if (user.status !== "active") {
    return res.status(403).json({
      success: false,
      code: user.status === "blocked" ? "ACCOUNT_BLOCKED" : "ACCOUNT_UNAVAILABLE",
      message:
        user.status === "blocked"
          ? "Your account is temporarily restricted. Please contact KitchenJobs support."
          : "This account is no longer available. Please contact KitchenJobs support.",
    });
  }

  if (role && user.role !== role) {
    return res.status(403).json({
      success: false,
      message: buildWrongPortalMessage(user.role),
      data: {
        role: user.role,
      },
    });
  }

  const passwordResult = await user.comparePassword(password);

  if (!passwordResult.valid) {
    return res.status(401).json({
      success: false,
      code: "LOGIN_CREDENTIALS_INVALID",
      message: "The email or password is incorrect. Please try again.",
    });
  }

  if (passwordResult.needsUpgrade) {
    user.password = await hashPassword(password);
    user.passwordAlreadyHashed = true;
    await user.save();
  }

  if (!isValidIndianPhone(user.phone)) {
    return res.status(403).json({
      success: false,
      code: "PHONE_REQUIRED",
      message:
        "A verified mobile number is required before signing in. Please contact support to update your account.",
    });
  }

  const otpMeta = await createAndSendAuthOtp({
    user,
    phone: user.phone,
    purpose: "login",
  });

  return res.status(200).json({
    success: true,
    message: "Password verified. Enter the OTP sent to your mobile number.",
    data: {
      requiresOtp: true,
      phone: user.phone,
      maskedPhone: `******${String(user.phone).slice(-4)}`,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      ...otpMeta,
    },
  });
};

export const googleAuth = async (req, res) => {
  try {
    const {
      idToken,
      accessToken: googleAccessToken,
      authorizationCode,
      redirectUri,
    } = req.body;
    const googleMode = req.body.googleMode === "signup" ? "signup" : "login";
    const role = sanitizeRole(req.body.role);
    const googleUser = await verifyGoogleCredential({
      idToken,
      accessToken: googleAccessToken,
      authorizationCode,
      redirectUri,
    });

    if (!googleUser?.email || !googleUser?.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid Google account.",
      });
    }

    if (!googleUser.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Google email is not verified.",
      });
    }

    const normalizedEmail = googleUser.email.trim().toLowerCase();
    let isNewGoogleUser = false;

    let user = await User.findOne({
      $or: [{ googleId: googleUser.sub }, { email: normalizedEmail }],
    }).select("+googleId +tokenVersion +avatarKey");

    if (user) {
      if (user.status !== "active") {
        return res.status(403).json({
          success: false,
          message: "Your account is not active.",
        });
      }

      if (role && user.role !== role) {
        return res.status(403).json({
          success: false,
          message: buildWrongPortalMessage(user.role),
          data: {
            role: user.role,
          },
        });
      }

      let shouldSave = false;

      if (!user.googleId) {
        user.googleId = googleUser.sub;
        shouldSave = true;
      }

      if (user.authProvider !== "google") {
        user.hasLocalPassword = true;
        user.authProvider = "google";
        shouldSave = true;
      }

      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        shouldSave = true;
      }


      if (shouldSave) await user.save();
    } else {
      if (googleMode !== "signup") {
        return res.status(404).json({
          success: false,
          code: "GOOGLE_ACCOUNT_NOT_FOUND",
          message: "No KitchenJobs account is linked to this Google email. Create an account first, then continue with Google.",
          data: { role },
        });
      }

      if (!PUBLIC_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Role is required for first Google signup and must be candidate or recruiter.",
        });
      }

      const consents = buildRegistrationConsents(req, "google");
      if (!consents.terms.accepted) {
        return res.status(400).json({ success: false, code: "TERMS_CONSENT_REQUIRED", message: "Accept the Terms and Conditions before creating an account with Google." });
      }

      const temporaryPassword = `${crypto.randomBytes(12).toString("base64url")}Aa1!`;
      const temporaryPasswordExpiresAt = new Date(
        Date.now() + GOOGLE_TEMPORARY_PASSWORD_DAYS * 24 * 60 * 60 * 1000
      );
      user = await User.create({
        name: sanitizeName(googleUser.name || normalizedEmail.split("@")[0]),
        email: normalizedEmail,
        password: crypto.randomBytes(32).toString("hex"),
        role,
        authProvider: "google",
        hasLocalPassword: false,
        temporaryPasswordHash: await hashPassword(temporaryPassword),
        temporaryPasswordExpiresAt,
        googleId: googleUser.sub,
        isEmailVerified: true,
        consents,
      });
      user.$locals.googleTemporaryPassword = temporaryPassword;
      user.$locals.googleTemporaryPasswordExpiresAt = temporaryPasswordExpiresAt;
      isNewGoogleUser = true;
    }

    if (!(await prepareAndIssuePublicAuthSession({ req, res, user }))) return;

    if (isNewGoogleUser) {
      const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, "");
      await sendEmailSafely(
        {
          to: user.email,
          subject: "Welcome to KitchenJobs",
          html: welcomeEmail({
            name: user.name,
            role: user.role,
            dashboardUrl: clientUrl
              ? `${clientUrl}/${user.role}/dashboard`
              : undefined,
            temporaryPassword: user.$locals.googleTemporaryPassword,
            temporaryPasswordExpiresAt: user.$locals.googleTemporaryPasswordExpiresAt,
            createPasswordUrl: clientUrl
              ? `${clientUrl}/create-password`
              : undefined,
          }),
          tags: [{ name: "category", value: "welcome" }],
        },
        "Google welcome email"
      );
    }

    return res.status(200).json({
      success: true,
      message: isNewGoogleUser
        ? "Google registration successful"
        : "Google login successful",
      data: {
        user: buildUserPayload(user),
      },
    });
  } catch (error) {
    console.error("Google authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: error.message || "Google authentication failed.",
      ...(process.env.NODE_ENV !== "production" && {
        code: error.response?.data?.error || "GOOGLE_AUTH_FAILED",
      }),
    });
  }
};

export const refreshSession = async (req, res) => {
  const refreshToken = req.cookies?.[refreshCookieName];

  if (!refreshToken) {
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_REQUIRED",
      message: "Please sign in to continue.",
    });
  }

  const tokenHash = hashRefreshToken(refreshToken);
  const session = await RefreshSession.findOne({ tokenHash });

  if (!session) {
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_INVALID",
      message: "Please sign in again.",
    });
  }

  if (session.revokedAt) {
    const rotationGraceMs = Math.min(
      Math.max(Number(process.env.REFRESH_ROTATION_GRACE_MS || 10_000), 1_000),
      30_000
    );
    if (
      session.replacedBy &&
      Date.now() - new Date(session.revokedAt).getTime() <= rotationGraceMs
    ) {
      return res.status(409).json({
        success: false,
        code: "REFRESH_IN_PROGRESS",
        message: "A session refresh is already in progress. Please retry once.",
      });
    }
    await revokeRefreshFamily(session.familyId);
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_REUSED",
      message: "For your security, please sign in again.",
    });
  }

  if (session.expiresAt <= new Date()) {
    session.revokedAt = new Date();
    await session.save();
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_EXPIRED",
      message: "Your session expired. Please sign in again.",
    });
  }

  const user = await User.findById(session.user).select("+tokenVersion +avatarKey");

  if (!user || user.status !== "active") {
    await revokeRefreshFamily(session.familyId);
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_ACCOUNT_UNAVAILABLE",
      message: "Please sign in again.",
    });
  }

  if (Number(session.tokenVersion || 0) !== Number(user.tokenVersion || 0)) {
    await revokeRefreshFamily(session.familyId);
    clearAccessCookie(res);
    clearRefreshCookie(res);
    return res.status(401).json({
      success: false,
      code: "REFRESH_REVOKED",
      message: "Your session is no longer active. Please sign in again.",
    });
  }

  const rotated = await rotateRefreshSession({
    currentSession: session,
    user,
    req,
  });
  if (!rotated) {
    return res.status(409).json({
      success: false,
      code: "REFRESH_IN_PROGRESS",
      message: "A session refresh is already in progress. Please retry once.",
    });
  }
  const { token: nextRefreshToken } = rotated;

  const accessToken = generateAccessToken(user);
  setAccessCookie(res, accessToken);
  setRefreshCookie(res, nextRefreshToken);

  return res.status(200).json({
    success: true,
    message: "Session refreshed successfully.",
    data: {
      user: buildUserPayload(user),
    },
  });
};
export const logout = async (req, res) => {
  const refreshToken = req.cookies?.[refreshCookieName];
  if (refreshToken) {
    await RefreshSession.updateOne(
      { tokenHash: hashRefreshToken(refreshToken), user: req.user._id },
      { $set: { revokedAt: new Date() } }
    );
  }
  clearAccessCookie(res);
  clearRefreshCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

export const logoutAll = async (req, res) => {
  await User.updateOne(
    { _id: req.user._id },
    { $inc: { tokenVersion: 1 } }
  );
  await revokeUserRefreshSessions(req.user._id);
  clearAccessCookie(res);
  clearRefreshCookie(res);
  clearCsrfCookie(res);
  return res.status(200).json({
    success: true,
    message: "Logged out from all devices successfully",
  });
};

export const getCsrfToken = async (req, res) => {
  const csrfToken = setCsrfCookie(res);

  return res.status(200).json({
    success: true,
    data: {
      csrfToken,
    },
  });
};

export const getMe = async (req, res) => {
  const userPayload = buildUserPayload(req.user);

  if (req.user.role === "recruiter") {
    const recruiter = await Recruiter.findOne({ user: req.user._id });
    if (recruiter) {
      const onboarding = syncRecruiterOnboardingStatus(recruiter);
      if (onboarding.changed) await recruiter.save();
      userPayload.onboarding = {
        hiringModeSelected: onboarding.hiringModeSelected,
        verificationSubmitted: onboarding.verificationSubmitted,
        requiredProfileCompleted: onboarding.requiredProfileCompleted,
        completed: onboarding.completed,
        completedAt: onboarding.completedAt,
        nextStep: onboarding.nextStep,
      };
      userPayload.verificationStatus = recruiter.verification?.status || "not_started";
      userPayload.recruiterContext = {
        accountMode: recruiter.accountMode || "normal",
        agencyVerified:
          recruiter.accountMode === "agency" && recruiter.verification?.status === "verified",
        plan: {
          name: recruiter.plan?.name || "Free",
          interviewCredits: Number(recruiter.plan?.interviewCredits || 0),
          resumeSearchCredits: Number(recruiter.plan?.resumeSearchCredits || 0),
          candidateUnlocks: Number(recruiter.plan?.candidateUnlocks || 0),
          aiCredits: Number(recruiter.plan?.aiCredits || 0),
          endorsementCredits: Number(recruiter.plan?.endorsementCredits || 0),
          analyticsLevel: recruiter.plan?.analyticsLevel || "basic",
        },
      };
    }
  }

  res.status(200).json({
    success: true,
    data: {
      user: userPayload,
    },
  });
};








