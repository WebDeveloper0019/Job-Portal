import express from "express";
import {
  authorizeCandidateResumePrint,
  deleteCandidateResume,
  generateAiResumeDraft,
  generateCandidateCareerGuidance,
  generateCandidateCoverLetter,
  generateCandidateInterviewPrep,
  getCandidateAvatar,
  getCandidateDashboard,
  getCandidateResume,
  getMyCandidateProfile,
  uploadCandidateAvatar,
  uploadCandidateResume,
  updateCandidateSettings,
  updateMyCandidateProfile,
  scoreCandidateResume,
  saveCandidateResumeStudio,
  downloadCandidateResumeStudio,
} from "../controllers/candidateController.js";
import { scheduleCandidateAccountDeletion } from "../controllers/accountDeletionController.js";
import { getMyJobApplicationStatus } from "../controllers/applicationController.js";
import {
  getMySavedJobs,
  getSavedJobStatus,
  removeSavedJob,
  saveJob,
} from "../controllers/savedJobController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";
import {
  uploadAvatarFile,
  uploadResumeFile,
} from "../middlewares/uploadMiddleware.js";
import { getCandidateJobAlerts, getCandidateJobAlertPreferences, markJobAlertViewed, updateCandidateJobAlertPreferences } from "../controllers/jobAlertController.js";
import { createCandidateCheckout, getCandidateBillingTransactions, getCandidateInvoice, getCandidatePlans, reconcileCandidatePayment, redeemCandidateLaunchCoupon, requestCandidateCancellation, requestCandidateRefund } from "../controllers/candidateBillingController.js";
import { valkeyRateLimit } from "../middlewares/valkeyRateLimit.js";
import {
  getCandidateHiringInbox,
  getCandidateHiringWorkspace,
  sendCandidateHiringMessage,
  submitCandidateAssignment,
} from "../controllers/hiringWorkflowController.js";
import {
  deleteCandidateSavedSearch,
  getCandidateSavedSearches,
  saveCandidateSearch,
} from "../controllers/candidateSavedSearchController.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("candidate"));
const candidateAiRateLimit = valkeyRateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyPrefix: "candidate-ai",
  requireDistributed: true,
  message: "Too many AI requests. Please wait a minute before trying again.",
  keyGenerator: (req) => String(req.user?._id || req.ip || "unknown"),
});
router.use("/billing", valkeyRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  keyPrefix: "candidate-billing",
  requireDistributed: true,
  message: "Too many billing requests. Please wait before trying again.",
  keyGenerator: (req) => String(req.user?._id || req.ip || "unknown"),
}));

router.get("/dashboard", getCandidateDashboard);
router.get("/hiring-inbox", getCandidateHiringInbox);
router.get(
  "/applications/:applicationId/hiring-workspace",
  getCandidateHiringWorkspace
);
router.post(
  "/applications/:applicationId/messages",
  sendCandidateHiringMessage
);
router.put(
  "/assignments/:assignmentId/submission",
  submitCandidateAssignment
);
router.get("/plans", getCandidatePlans);
router.post("/billing/checkout", createCandidateCheckout);
router.post("/billing/promotions/redeem", redeemCandidateLaunchCoupon);
router.get("/billing/transactions", getCandidateBillingTransactions);
router.get("/billing/invoices/:transactionId", getCandidateInvoice);
router.post("/billing/transactions/:transactionId/refund", requestCandidateRefund);
router.post("/billing/transactions/:transactionId/reconcile", reconcileCandidatePayment);
router.post("/billing/cancellation", requestCandidateCancellation);

router.get("/me", getMyCandidateProfile);
router.patch("/me", updateMyCandidateProfile);

router.get("/resume", getCandidateResume);
router.put("/resume/studio", saveCandidateResumeStudio);
router.post("/resume/studio/download", downloadCandidateResumeStudio);
router.post("/resume/ai", candidateAiRateLimit, generateAiResumeDraft);
router.post("/resume/ats-score", scoreCandidateResume);
router.post("/resume/print-authorize", authorizeCandidateResumePrint);
router.post("/resume/upload", uploadResumeFile, uploadCandidateResume);
router.delete("/resume", deleteCandidateResume);
router.post("/career-tools/cover-letter", candidateAiRateLimit, generateCandidateCoverLetter);
router.post("/career-tools/interview-prep", candidateAiRateLimit, generateCandidateInterviewPrep);
router.post("/career-tools/guidance", candidateAiRateLimit, generateCandidateCareerGuidance);

router.post("/avatar/upload", uploadAvatarFile, uploadCandidateAvatar);
router.get("/avatar", getCandidateAvatar);

router.patch("/settings", updateCandidateSettings);
router.get("/job-alerts", getCandidateJobAlerts);
router.get("/job-alerts/preferences", getCandidateJobAlertPreferences);
router.patch("/job-alerts/preferences", updateCandidateJobAlertPreferences);
router.post("/job-alerts/:jobId/view", markJobAlertViewed);
router.delete("/account", scheduleCandidateAccountDeletion);

router.get("/jobs/:jobId/application-status", getMyJobApplicationStatus);
router.get("/saved-jobs", getMySavedJobs);
router.get("/saved-jobs/:jobId/status", getSavedJobStatus);
router.post("/saved-jobs/:jobId", saveJob);
router.delete("/saved-jobs/:jobId", removeSavedJob);
router.get("/saved-searches", getCandidateSavedSearches);
router.post("/saved-searches", saveCandidateSearch);
router.delete("/saved-searches/:searchId", deleteCandidateSavedSearch);

export default router;


