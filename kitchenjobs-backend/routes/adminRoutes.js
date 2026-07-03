import express from "express";
import {
  getAdminDashboardOverview,
  getAdminInquiries,
  getAdminInquiryById,
  updateAdminInquiryStatus,
  addAdminInquiryNote,
  replyAdminInquiry,
  approveRecruiterVerification,
  getAdminApplicationById,
  getAdminApplications,
  getAdminCandidateById,
  getAdminCandidates,
  getAdminEmploymentEndorsements,
  getAdminJobById,
  getAdminJobs,
  getAdminJobsReport,
  getAdminUsers,
  getRecruiterVerificationById,
  getRecruiterVerifications,
  getAdminInvoices,
  getAdminNotifications,
  getAdminOtpLogs,
  getAdminPaymentTransactions,
  getAdminRevenueReport,
  getAdminUsersReport,
  rejectRecruiterVerification,
  updateAdminApplicationStatus,
  updateAdminEmploymentEndorsement,
  updateAdminJob,
  updateAdminTransactionRefund,
  updateAdminUserStatus,
} from "../controllers/adminController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protectAdmin);

router.get("/dashboard/overview", getAdminDashboardOverview);
router.patch("/users/:userId/status", updateAdminUserStatus);
router.get("/users/candidates", getAdminCandidates);
router.get("/users/candidates/:candidateId", getAdminCandidateById);
router.get("/users/admins", getAdminUsers);
router.get("/jobs", getAdminJobs);
router.get("/jobs/:jobId", getAdminJobById);
router.patch("/jobs/:jobId", updateAdminJob);
router.get("/applications", getAdminApplications);
router.get("/applications/:applicationId", getAdminApplicationById);
router.patch("/applications/:applicationId/status", updateAdminApplicationStatus);
router.get("/notifications", getAdminNotifications);
router.get("/otp-logs", getAdminOtpLogs);
router.get("/reports/users", getAdminUsersReport);
router.get("/reports/jobs", getAdminJobsReport);
router.get("/reports/revenue", getAdminRevenueReport);
router.get("/payments/transactions", getAdminPaymentTransactions);
router.get("/payments/invoices", getAdminInvoices);
router.patch(
  "/payments/transactions/:transactionId/refund",
  updateAdminTransactionRefund
);
router.get("/endorsements", getAdminEmploymentEndorsements);
router.patch("/endorsements/:endorsementId", updateAdminEmploymentEndorsement);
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

