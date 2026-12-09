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
  archiveAdminBlogPost,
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
  getAdminCandidateById,
  getAdminCandidates,
  getAdminComplaintById,
  getAdminComplaintAttachment,
  getAdminComplaints,
  getAdminDeliveryLogs,
  getAdminEmploymentEndorsements,
  getAdminInvoiceById,
  getAdminJobById,
  getAdminJobSocialPromotion,
  confirmAdminJobLinkedInShare,
  extendAdminJob,
  getAdminJobs,
  getAdminJobsReport,
  getAdminPlanCatalog,
  updateAdminPlanCatalog,
  getAdminRoles,
  getAdminSettings,
  updateAdminChatbotVisibility,
  updateAdminBillingTax,
  updateAdminSocialMedia,
  getAdminSubscriptions,
  updateAdminCandidateSubscription,
  updateAdminCandidateRefund,
  getAdminUsers,
  getAdminDeletedUsers,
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
  scheduleAdminUserDeletion,
  restoreAdminDeletedUser,
  permanentlyDeleteAdminDeletedUser,
  updateAdminApplicationStatus,
  updateAdminBlogCategory,
  updateAdminBlogPost,
  updateAdminComplaint,
  updateAdminEmploymentEndorsement,
  updateAdminJob,
  updateAdminTransactionRefund,
  updateAdminUserContact,
  updateAdminUserStatus,
  updateManagedAdminCredentials,
  updateManagedAdminStatus,
  revokeManagedAdminSessions,
  forceManagedAdminPasswordReset,
  resetManagedAdminMfa,
  updateRecruiterVerificationAccess,
  getPendingCompanyContent,
  moderateCompanyCoverImage,
  moderateCompanyMedia,
  moderateCompanyReview,
  uploadAdminBlogCoverImage,
  searchDirectEmailRecipients,
  sendDirectAdminEmail,
} from "../controllers/adminController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";
import {
  requireAdminAccess,
  requireAdminEditor,
  requireAnyAdminAccess,
  requireSupremeAdmin,
} from "../middlewares/adminAccess.middleware.js";
import { uploadBlogCoverImageFile } from "../middlewares/uploadMiddleware.js";
import { valkeyRateLimit } from "../middlewares/valkeyRateLimit.js";
import { getAdminJobAlertAnalytics, getAdminJobAlertConfig, updateAdminJobAlertConfig } from "../controllers/jobAlertController.js";
import { getAdminNewsletterSubscriptions } from "../controllers/newsletterController.js";
import { archiveAdminPromotionCoupon, createAdminPromotionCoupon, getAdminPromotionCoupons, previewPromotionOfferCampaign, scheduleRecruiterOfferCampaign, searchRecruiterOfferRecipients, updateAdminPromotionCoupon, updateRecruiterOfferCampaignStatus } from "../controllers/promotionCouponController.js";
import { getOperationalHealth } from "../controllers/operationalHealthController.js";
import { getOperationalIncidents, updateOperationalIncident } from "../controllers/operationalIncidentController.js";
import { getActivationFunnel } from "../controllers/activationFunnelController.js";
import { getMarketplaceHealth } from "../controllers/marketplaceHealthController.js";

const router = express.Router();

const adminCredentialControlRateLimit = valkeyRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: "rate-limit:admin-credential-control",
  requireDistributed: true,
  message: "Too many admin security changes. Please wait and try again.",
});

const directEmailRateLimit = valkeyRateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  keyPrefix: "rate-limit:admin-direct-email",
  requireDistributed: true,
  message: "Direct email limit reached. Please wait before sending another message.",
});

router.use(protectAdmin);

router.use("/activity-logs", requireSupremeAdmin);
router.use("/settings", requireSupremeAdmin);
router.use("/assignments", requireSupremeAdmin);
router.use("/users/admins", requireSupremeAdmin);
router.use("/communications/email", requireSupremeAdmin);
router.use("/users/admins/:userId", adminCredentialControlRateLimit);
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
router.use("/company-content", requireAdminAccess("verification"));
router.use("/cms", requireAdminAccess("cms"));
router.use(requireAdminEditor);

router.get(
  "/dashboard/overview",
  requireAdminAccess("dashboard"),
  getAdminDashboardOverview
);
router.get("/activity-logs", getAdminActivityLogs);
router.get("/settings", getAdminSettings);
router.get("/settings/operational-health", getOperationalHealth);
router.get("/settings/incidents", getOperationalIncidents);
router.patch("/settings/incidents/:incidentId", updateOperationalIncident);
router.patch("/settings/chatbot", updateAdminChatbotVisibility);
router.patch("/settings/billing-tax", updateAdminBillingTax);
router.patch("/settings/social-media", updateAdminSocialMedia);
router.get("/settings/roles", getAdminRoles);
router.get("/assignments", getAdminAssignments);
router.post("/assignments", saveAdminAssignment);
router.delete("/assignments/:assignmentId", deleteAdminAssignment);
router.get("/communications/email/recipients", searchDirectEmailRecipients);
router.post("/communications/email", directEmailRateLimit, sendDirectAdminEmail);
router.get("/users/deleted", requireAnyAdminAccess("candidates", "recruiters"), getAdminDeletedUsers);
router.patch("/users/:userId/restore", requireAnyAdminAccess("candidates", "recruiters"), restoreAdminDeletedUser);
router.delete("/users/:userId/permanent", requireSupremeAdmin, permanentlyDeleteAdminDeletedUser);
router.delete("/users/:userId", requireAnyAdminAccess("candidates", "recruiters"), scheduleAdminUserDeletion);
router.patch("/users/:userId/status", requireAnyAdminAccess("candidates", "recruiters"), updateAdminUserStatus);
router.get("/users/candidates", requireAdminAccess("candidates"), getAdminCandidates);
router.get("/users/candidates/:candidateId", requireAdminAccess("candidates"), getAdminCandidateById);
router.patch("/users/candidates/:candidateId/avatar/approve", requireAdminAccess("candidates"), approveCandidateAvatar);
router.patch("/users/candidates/:candidateId/avatar/reject", requireAdminAccess("candidates"), rejectCandidateAvatar);
router.get("/users/admins", getAdminUsers);
router.patch("/users/admins/:userId/credentials", updateManagedAdminCredentials);
router.patch("/users/admins/:userId/status", updateManagedAdminStatus);
router.post("/users/admins/:userId/revoke-sessions", revokeManagedAdminSessions);
router.post("/users/admins/:userId/force-password-reset", forceManagedAdminPasswordReset);
router.post("/users/admins/:userId/reset-mfa", resetManagedAdminMfa);
router.get("/cms/blog-categories", getAdminBlogCategories);
router.post("/cms/blog-categories", createAdminBlogCategory);
router.patch("/cms/blog-categories/:categoryId", updateAdminBlogCategory);
router.delete("/cms/blog-categories/:categoryId", deleteAdminBlogCategory);
router.get("/cms/blogs", getAdminBlogPosts);
router.post("/cms/blogs/cover-image", uploadBlogCoverImageFile, uploadAdminBlogCoverImage);
router.post("/cms/blogs", createAdminBlogPost);
router.get("/cms/blogs/:postId", getAdminBlogPostById);
router.patch("/cms/blogs/:postId", updateAdminBlogPost);
router.patch("/cms/blogs/:postId/archive", archiveAdminBlogPost);
router.delete("/cms/blogs/:postId", deleteAdminBlogPost);
router.get("/jobs", getAdminJobs);
router.get("/jobs/:jobId", getAdminJobById);
router.patch("/jobs/:jobId", updateAdminJob);
router.post("/jobs/:jobId/extend", extendAdminJob);
router.get("/jobs/:jobId/social-promotion", getAdminJobSocialPromotion);
router.post("/jobs/:jobId/social-promotion/linkedin", confirmAdminJobLinkedInShare);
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
router.get("/reports/activation", getActivationFunnel);
router.get("/reports/marketplace-health", getMarketplaceHealth);
router.get("/reports/jobs", getAdminJobsReport);
router.get("/reports/revenue", getAdminRevenueReport);
router.get("/plans", getAdminPlanCatalog);
router.patch("/plans", updateAdminPlanCatalog);
router.get("/coupons", getAdminPromotionCoupons);
router.get("/coupons/recruiters/search", searchRecruiterOfferRecipients);
router.post("/coupons", createAdminPromotionCoupon);
router.post("/coupons/:couponId/email-campaign/preview", previewPromotionOfferCampaign);
router.post("/coupons/:couponId/email-campaign", scheduleRecruiterOfferCampaign);
router.patch("/coupons/:couponId/email-campaign", updateRecruiterOfferCampaignStatus);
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
router.get("/complaints/:complaintId/attachments/:attachmentId", getAdminComplaintAttachment);
router.patch("/complaints/:complaintId", updateAdminComplaint);
router.get("/endorsements", getAdminEmploymentEndorsements);
router.patch("/endorsements/:endorsementId", updateAdminEmploymentEndorsement);
router.get("/inquiries", getAdminInquiries);
router.get("/inquiries/:inquiryId", getAdminInquiryById);
router.patch("/inquiries/:inquiryId/status", updateAdminInquiryStatus);
router.post("/inquiries/:inquiryId/notes", addAdminInquiryNote);
router.post("/inquiries/:inquiryId/reply", replyAdminInquiry);
router.get("/recruiters/verifications", requireAnyAdminAccess("recruiters", "verification"), getRecruiterVerifications);
router.get(
  "/recruiters/:recruiterId/verification",
  requireAnyAdminAccess("recruiters", "verification"),
  getRecruiterVerificationById
);
router.patch(
  "/recruiters/:recruiterId/verification/approve",
  requireAdminAccess("verification"),
  approveRecruiterVerification
);
router.patch(
  "/recruiters/:recruiterId/verification/reject",
  requireAdminAccess("verification"),
  rejectRecruiterVerification
);
router.patch(
  "/recruiters/:recruiterId/verification/update-access",
  requireAdminAccess("verification"),
  updateRecruiterVerificationAccess
);
router.patch("/users/:userId/contact", requireAnyAdminAccess("candidates", "recruiters"), updateAdminUserContact);
router.get("/company-content", getPendingCompanyContent);
router.patch("/company-content/reviews/:reviewId", moderateCompanyReview);
router.patch("/company-content/companies/:companyId/cover", moderateCompanyCoverImage);
router.patch("/company-content/companies/:companyId/media/:mediaId", moderateCompanyMedia);

export default router;

