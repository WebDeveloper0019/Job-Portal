import express from "express";
import {
  getMe,
  getCsrfToken,
  googleAuth,
  login,
  logout,
  register,
  sendRegistrationOtp,
  verifyRegistrationOtp,
} from "../controllers/auth.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/register/send-otp", sendRegistrationOtp);
router.post("/register/verify-otp", verifyRegistrationOtp);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/logout", protect, logout);
router.get("/csrf", getCsrfToken);
router.get("/me", protect, getMe);

export default router;
