import express from "express";
import {
  adminLogin,
  adminLogout,
  extendAdminSession,
  getAdminMe,
  resetAdminPasswordWithOtp,
  sendAdminPasswordResetOtp,
  startAdminAuthenticatorSetup,
  startAdminPasskeyRegistration,
  updateAdminMe,
  updateAdminTwoFactorPreference,
  verifyAdminAuthenticatorSetup,
  verifyAdminPasskeyRegistration,
  verifyAdminProfileChange,
  verifyAdminLoginOtp,
  verifyAdminLoginPasskey,
} from "../controllers/adminAuthController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", adminLogin);
router.post("/login/verify-otp", verifyAdminLoginOtp);
router.post("/login/passkey/verify", verifyAdminLoginPasskey);
router.post("/password/send-reset-otp", sendAdminPasswordResetOtp);
router.post("/password/reset-with-otp", resetAdminPasswordWithOtp);
router.get("/me", protectAdmin, getAdminMe);
router.post("/session/extend", protectAdmin, extendAdminSession);
router.patch("/me", protectAdmin, updateAdminMe);
router.post("/me/verify-contact-change", protectAdmin, verifyAdminProfileChange);
router.post("/me/2fa/authenticator/start", protectAdmin, startAdminAuthenticatorSetup);
router.post("/me/2fa/authenticator/verify", protectAdmin, verifyAdminAuthenticatorSetup);
router.post("/me/2fa/passkey/start", protectAdmin, startAdminPasskeyRegistration);
router.post("/me/2fa/passkey/verify", protectAdmin, verifyAdminPasskeyRegistration);
router.patch("/me/2fa", protectAdmin, updateAdminTwoFactorPreference);
router.post("/logout", protectAdmin, adminLogout);

export default router;
