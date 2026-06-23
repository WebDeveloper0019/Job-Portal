import express from "express";
import {
  approveRecruiterVerification,
  getRecruiterVerificationById,
  getRecruiterVerifications,
  rejectRecruiterVerification,
} from "../controllers/adminController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("admin"));

router.get("/recruiters/verifications", getRecruiterVerifications);
router.get(
  "/recruiters/:recruiterId/verification",
  getRecruiterVerificationById
);
router.patch(
  "/recruiters/:recruiterId/verification/approve",
  approveRecruiterVerification
);
router.patch(
  "/recruiters/:recruiterId/verification/reject",
  rejectRecruiterVerification
);

export default router;
