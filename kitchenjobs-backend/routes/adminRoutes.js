import express from "express";
import {
  getAdminDashboardOverview,
  getAdminInquiries,
  getAdminInquiryById,
  updateAdminInquiryStatus,
  addAdminInquiryNote,
  replyAdminInquiry,
  approveRecruiterVerification,
  getRecruiterVerificationById,
  getRecruiterVerifications,
  rejectRecruiterVerification,
} from "../controllers/adminController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protectAdmin);

router.get("/dashboard/overview", getAdminDashboardOverview);
router.get("/inquiries", getAdminInquiries);
router.get("/inquiries/:inquiryId", getAdminInquiryById);
router.patch("/inquiries/:inquiryId/status", updateAdminInquiryStatus);
router.post("/inquiries/:inquiryId/notes", addAdminInquiryNote);
router.post("/inquiries/:inquiryId/reply", replyAdminInquiry);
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

