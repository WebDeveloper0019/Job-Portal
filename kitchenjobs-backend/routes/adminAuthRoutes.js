import express from "express";
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  verifyAdminLoginOtp,
} from "../controllers/adminAuthController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/login", adminLogin);
router.post("/login/verify-otp", verifyAdminLoginOtp);
router.get("/me", protectAdmin, getAdminMe);
router.post("/logout", protectAdmin, adminLogout);

export default router;
