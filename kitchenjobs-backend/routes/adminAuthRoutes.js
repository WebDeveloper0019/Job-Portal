import express from "express";
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  resetAdminPasswordWithOtp,
  sendAdminPasswordResetOtp,
  updateAdminMe,
  verifyAdminProfileChange,
  verifyAdminLoginOtp,
} from "../controllers/adminAuthController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", adminLogin);
router.post("/login/verify-otp", verifyAdminLoginOtp);
router.post("/password/send-reset-otp", sendAdminPasswordResetOtp);
router.post("/password/reset-with-otp", resetAdminPasswordWithOtp);
router.get("/me", protectAdmin, getAdminMe);
router.patch("/me", protectAdmin, updateAdminMe);
router.post("/me/verify-contact-change", protectAdmin, verifyAdminProfileChange);
router.post("/logout", protectAdmin, adminLogout);

export default router;
