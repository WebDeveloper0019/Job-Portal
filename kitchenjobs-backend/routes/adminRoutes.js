import express from "express";
import {
  getAdminDashboardOverview,
  getAdminInquiries,
  getAdminInquiryById,
  updateAdminInquiryStatus,
  addAdminInquiryNote,
  replyAdminInquiry,
  approveCandidateAvatar,
  approveRecruiterVerification,
  createAdminBlogPost,
  createAdminBlogCategory,
  deleteAdminAssignment,
  deleteAdminBlogCategory,
  deleteAdminBlogPost,
  getAdminApplicationById,
  getAdminApplications,
  getAdminAssignments,
  getAdminActivityLogs,
  getAdminBlogPostById,
  getAdminBlogPosts,
  getAdminBlogCategories,
  forceDeleteAdminCandidate,
  getAdminCandidateById,
  getAdminCandidates,
  getAdminComplaintById,
  getAdminComplaints,
  getAdminDeliveryLogs,
  getAdminEmploymentEndorsements,
  getAdminInvoiceById,
  getAdminJobById,
  getAdminJobs,
  getAdminJobsReport,
  getAdminPlanCatalog,
  updateAdminPlanCatalog,
  getAdminRoles,
  getAdminSettings,
  getAdminSubscriptions,
  updateAdminCandidateSubscription,
  updateAdminCandidateRefund,
  getAdminUsers,
  getRecruiterVerificationById,
  getRecruiterVerifications,
  getAdminInvoices,
  getAdminNotifications,
  getAdminOtpLogs,
  getAdminPaymentTransactions,
  getAdminRevenueReport,
  getAdminUsersReport,
  rejectCandidateAvatar,
  rejectRecruiterVerification,
  saveAdminAssignment,
  updateAdminApplicationStatus,
  updateAdminBlogCategory,
  updateAdminBlogPost,
  updateAdminComplaint,
  updateAdminEmploymentEndorsement,
  updateAdminJob,
  updateAdminTransactionRefund,
  updateAdminUserContact,
  updateAdminUserStatus,
  updateRecruiterVerificationAccess,
  getPendingCompanyContent,
  moderateCompanyCoverImage,
  moderateCompanyMedia,
  moderateCompanyReview,
  uploadAdminBlogCoverImage,
} from "../controllers/adminController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";
import { requireAdminAccess } from "../middlewares/adminAccess.middleware.js";
import { uploadBlogCoverImageFile } from "../middlewares/uploadMiddleware.js";
import { getAdminJobAlertAnalytics, getAdminJobAlertConfig, updateAdminJobAlertConfig } from "../controllers/jobAlertController.js";
import { getAdminNewsletterSubscriptions } from "../controllers/newsletterController.js";
import { archiveAdminPromotionCoupon, createAdminPromotionCoupon, getAdminPromotionCoupons, updateAdminPromotionCoupon } from "../controllers/promotionCouponController.js";

const router = express.Router();

router.use(protectAdmin);

router.use("/activity-logs", requireAdminAccess("settings"));
router.use("/settings", requireAdminAccess("settings"));
router.use("/assignments", requireAdminAccess("settings"));
router.use("/users", requireAdminAccess("users"));
router.use("/jobs", requireAdminAccess("jobs"));
router.use("/applications", requireAdminAccess("applications"));
router.use("/notifications", requireAdminAccess("notifications"));
router.use("/job-alerts", requireAdminAccess("notifications"));
router.use("/newsletter", requireAdminAccess("notifications"));
router.use("/delivery-logs", requireAdminAccess("notifications"));
router.use("/otp-logs", requireAdminAccess("notifications"));
router.use("/reports", requireAdminAccess("reports"));
router.use("/plans", requireAdminAccess("billing"));
router.use("/coupons", requireAdminAccess("billing"));
router.use("/subscriptions", requireAdminAccess("billing"));
router.use("/payments", requireAdminAccess("billing"));
router.use("/complaints", requireAdminAccess("support"));
router.use("/inquiries", requireAdminAccess("support"));
router.use("/endorsements", requireAdminAccess("verification"));
router.use("/recruiters", requireAdminAccess("verification"));
router.use("/company-content", requireAdminAccess("verification"));
router.use("/cms", requireAdminAccess("cms"));

router.get(
  "/dashboard/overview",
  requireAdminAccess("reports"),
  getAdminDashboardOverview
);
router.get("/activity-logs", getAdminActivityLogs);
router.get("/settings", getAdminSettings);
router.get("/settings/roles", getAdminRoles);
router.get("/assignments", getAdminAssignments);
router.post("/assignments", saveAdminAssignment);
router.delete("/assignments/:assignmentId", deleteAdminAssignment);
router.patch("/users/:userId/status", updateAdminUserStatus);
router.get("/users/candidates", getAdminCandidates);
router.get("/users/candidates/:candidateId", getAdminCandidateById);
router.patch("/users/candidates/:candidateId/avatar/approve", approveCandidateAvatar);
router.patch("/users/candidates/:candidateId/avatar/reject", rejectCandidateAvatar);
router.delete("/users/candidates/:candidateId/force-delete", forceDeleteAdminCandidate);
router.get("/users/admins", getAdminUsers);
router.get("/cms/blog-categories", getAdminBlogCategories);
router.post("/cms/blog-categories", createAdminBlogCategory);
router.patch("/cms/blog-categories/:categoryId", updateAdminBlogCategory);
router.delete("/cms/blog-categories/:categoryId", deleteAdminBlogCategory);
router.get("/cms/blogs", getAdminBlogPosts);
router.post("/cms/blogs/cover-image", uploadBlogCoverImageFile, uploadAdminBlogCoverImage);
router.post("/cms/blogs", createAdminBlogPost);
router.get("/cms/blogs/:postId", getAdminBlogPostById);
router.patch("/cms/blogs/:postId", updateAdminBlogPost);
router.delete("/cms/blogs/:postId", deleteAdminBlogPost);
router.get("/jobs", getAdminJobs);
router.get("/jobs/:jobId", getAdminJobById);
router.patch("/jobs/:jobId", updateAdminJob);
router.get("/applications", getAdminApplications);
router.get("/applications/:applicationId", getAdminApplicationById);
router.patch("/applications/:applicationId/status", updateAdminApplicationStatus);
router.get("/notifications", getAdminNotifications);
router.get("/job-alerts/analytics", getAdminJobAlertAnalytics);
router.get("/job-alerts/config", getAdminJobAlertConfig);
router.patch("/job-alerts/config", updateAdminJobAlertConfig);
router.get("/newsletter", getAdminNewsletterSubscriptions);
router.get("/delivery-logs", getAdminDeliveryLogs);
router.get("/otp-logs", getAdminOtpLogs);
router.get("/reports/users", getAdminUsersReport);
router.get("/reports/jobs", getAdminJobsReport);
router.get("/reports/revenue", getAdminRevenueReport);
router.get("/plans", getAdminPlanCatalog);
router.patch("/plans", updateAdminPlanCatalog);
router.get("/coupons", getAdminPromotionCoupons);
router.post("/coupons", createAdminPromotionCoupon);
router.patch("/coupons/:couponId", updateAdminPromotionCoupon);
router.delete("/coupons/:couponId", archiveAdminPromotionCoupon);
router.get("/subscriptions", getAdminSubscriptions);
router.patch("/subscriptions/candidates/:candidateId", updateAdminCandidateSubscription);
router.patch("/payments/candidate-transactions/:transactionId/refund", updateAdminCandidateRefund);
router.get("/payments/transactions", getAdminPaymentTransactions);
router.get("/payments/invoices", getAdminInvoices);
router.get("/payments/invoices/:invoiceId", getAdminInvoiceById);
router.patch(
  "/payments/transactions/:transactionId/refund",
  updateAdminTransactionRefund
);
router.get("/complaints", getAdminComplaints);
router.get("/complaints/:complaintId", getAdminComplaintById);
router.patch("/complaints/:complaintId", updateAdminComplaint);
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
router.patch(
  "/recruiters/:recruiterId/verification/update-access",
  updateRecruiterVerificationAccess
);
router.patch("/users/:userId/contact", updateAdminUserContact);
router.get("/company-content", getPendingCompanyContent);
router.patch("/company-content/reviews/:reviewId", moderateCompanyReview);
router.patch("/company-content/companies/:companyId/cover", moderateCompanyCoverImage);
router.patch("/company-content/companies/:companyId/media/:mediaId", moderateCompanyMedia);

export default router;

