import crypto from "crypto";
import bcrypt from "bcryptjs";
import axios from "axios";
import { OAuth2Client } from "google-auth-library";
import User from "../models/user.model.js";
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
  sanitizeLoginInput,
  sanitizeName,
  sanitizeOtpInput,
  sanitizeRegistrationInput,
  sanitizeRole,
} from "../utils/sanitizeAuthInput.js";
import { clearAccessCookie, setAccessCookie } from "../utils/authCookies.js";
import { clearCsrfCookie, setCsrfCookie } from "../utils/csrfToken.js";

const PUBLIC_ROLES = ["candidate", "recruiter"];
const DUMMY_REGISTRATION_OTP = process.env.DUMMY_REGISTRATION_OTP || "123456";
const OTP_EXPIRY_MINUTES = Number(process.env.REGISTRATION_OTP_EXPIRY_MINUTES || 5);
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const hashOtp = (phone, otp) => {
  const secret = process.env.JWT_ACCESS_SECRET || "kitchenjobs-dev-secret";
  return crypto
    .createHash("sha256")
    .update(`${phone}:${otp}:${secret}`)
    .digest("hex");
};

const buildUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
  authProvider: user.authProvider,
});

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

const verifyGoogleCredential = async ({ idToken, accessToken }) => {
  if (idToken) return verifyGoogleIdToken(idToken);
  if (accessToken) return verifyGoogleAccessToken(accessToken);
  throw new Error("Google token is required.");
};

export const register = async (req, res) => {
  return res.status(400).json({
    success: false,
    message: "Use /api/v1/auth/register/send-otp before creating an account.",
  });
};

export const sendRegistrationOtp = async (req, res) => {
  const { name, email, phone, password, role } = sanitizeRegistrationInput(
    req.body
  );

  if (!name || !email || !phone || !password || !role) {
    return res.status(400).json({
      success: false,
      message: "Name, email, phone, password and role are required.",
    });
  }

  if (!PUBLIC_ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: "Role must be candidate or recruiter.",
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
      message: "Email or phone is already registered.",
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const otpHash = hashOtp(phone, DUMMY_REGISTRATION_OTP);
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await deleteExistingPendingRegistrations({
    email,
    phone,
  });

  await savePendingRegistration({
    name,
    email,
    phone,
    passwordHash,
    role,
    otpHash,
    otpExpiresAt,
  }, OTP_EXPIRY_MINUTES * 60);

  return res.status(200).json({
    success: true,
    message: "Registration OTP sent successfully.",
    data: {
      phone,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      provider: "dummy",
      ...(process.env.NODE_ENV !== "production" && {
        testOtp: DUMMY_REGISTRATION_OTP,
      }),
    },
  });
};

export const verifyRegistrationOtp = async (req, res) => {
  const { phone, otp } = sanitizeOtpInput(req.body);

  if (!phone || !otp) {
    return res.status(400).json({
      success: false,
      message: "Phone and OTP are required.",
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

  const isOtpValid = pendingRegistration.otpHash === hashOtp(phone, otp);

  if (!isOtpValid) {
    await incrementPendingRegistrationAttempts(pendingRegistration);

    return res.status(401).json({
      success: false,
      message: "Invalid OTP.",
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
      message: "Email or phone is already registered.",
    });
  }

  const user = await User.create({
    name: pendingRegistration.name,
    email: pendingRegistration.email,
    phone: pendingRegistration.phone,
    password: pendingRegistration.passwordHash,
    passwordAlreadyHashed: true,
    role: pendingRegistration.role,
    isPhoneVerified: true,
  });

  await deletePendingRegistration({
    id: pendingRegistration._id,
    email: pendingRegistration.email,
    phone: pendingRegistration.phone,
  });

  const accessToken = generateAccessToken(user);
  setAccessCookie(res, accessToken);

  return res.status(201).json({
    success: true,
    message: "Registration completed successfully.",
    data: {
      user: buildUserPayload(user),
      accessToken,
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

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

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

  const isPasswordCorrect = await user.comparePassword(password);

  if (!isPasswordCorrect) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const accessToken = generateAccessToken(user);
  setAccessCookie(res, accessToken);

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: {
      user: buildUserPayload(user),
      accessToken,
    },
  });
};

export const googleAuth = async (req, res) => {
  try {
    const {
      idToken,
      accessToken: googleAccessToken,
    } = req.body;
    const role = sanitizeRole(req.body.role);
    const googleUser = await verifyGoogleCredential({
      idToken,
      accessToken: googleAccessToken,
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

    let user = await User.findOne({
      $or: [{ googleId: googleUser.sub }, { email: normalizedEmail }],
    }).select("+googleId");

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
        user.authProvider = "google";
        shouldSave = true;
      }

      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        shouldSave = true;
      }

      if (googleUser.picture && user.avatar !== googleUser.picture) {
        user.avatar = googleUser.picture;
        shouldSave = true;
      }

      if (shouldSave) await user.save();
    } else {
      if (!PUBLIC_ROLES.includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Role is required for first Google signup and must be candidate or recruiter.",
        });
      }

      user = await User.create({
        name: sanitizeName(googleUser.name || normalizedEmail.split("@")[0]),
        email: normalizedEmail,
        password: crypto.randomBytes(32).toString("hex"),
        role,
        authProvider: "google",
        googleId: googleUser.sub,
        avatar: googleUser.picture,
        isEmailVerified: true,
      });
    }

    const accessToken = generateAccessToken(user);
    setAccessCookie(res, accessToken);

    return res.status(200).json({
      success: true,
      message: user.createdAt?.getTime() === user.updatedAt?.getTime()
        ? "Google registration successful"
        : "Google login successful",
      data: {
        user: buildUserPayload(user),
        accessToken,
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

export const logout = async (req, res) => {
  clearAccessCookie(res);
  clearCsrfCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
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
  res.status(200).json({
    success: true,
    data: {
      user: buildUserPayload(req.user),
    },
  });
};
