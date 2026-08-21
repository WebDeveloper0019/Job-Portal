import express from "express";
import {
  changePassword,
  getMe,
  getCsrfToken,
  googleAuth,
  login,
  logout,
  logoutAll,
  refreshSession,
  replaceTemporaryPassword,
  register,
  resetPasswordWithOtp,
  sendLoginOtp,
  sendPasswordResetOtp,
  sendPhoneVerificationOtp,
  sendEmailVerificationOtp,
  sendRegistrationOtp,
  verifyLoginOtp,
  verifyPhoneVerificationOtp,
  verifyEmailVerificationOtp,
  verifyRegistrationOtp,
} from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/register/send-otp", sendRegistrationOtp);
router.post("/register/verify-otp", verifyRegistrationOtp);
router.post("/login", login);
router.post("/login/send-otp", sendLoginOtp);
router.post("/login/verify-otp", verifyLoginOtp);
router.post("/password/send-reset-otp", sendPasswordResetOtp);
router.post("/password/reset-with-otp", resetPasswordWithOtp);
router.post("/password/replace-temporary", replaceTemporaryPassword);
router.post("/password/change", protect, changePassword);
router.post("/phone/send-otp", protect, sendPhoneVerificationOtp);
router.post("/phone/verify-otp", protect, verifyPhoneVerificationOtp);
router.post("/email/send-otp", protect, sendEmailVerificationOtp);
router.post("/email/verify-otp", protect, verifyEmailVerificationOtp);
router.post("/google", googleAuth);
router.post("/refresh", refreshSession);
router.post("/logout", protect, logout);
router.post("/logout-all", protect, logoutAll);
router.get("/csrf", getCsrfToken);
router.get("/me", protect, getMe);

export default router;



