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
  scheduleCandidateAccountDeletion,
  updateCandidateSettings,
  updateMyCandidateProfile,
  scoreCandidateResume,
} from "../controllers/candidateController.js";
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
import { createCandidateCheckout, getCandidateBillingTransactions, getCandidateInvoice, getCandidatePlans, reconcileCandidatePayment, requestCandidateCancellation, requestCandidateRefund } from "../controllers/candidateBillingController.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("candidate"));

router.get("/dashboard", getCandidateDashboard);
router.get("/plans", getCandidatePlans);
router.post("/billing/checkout", createCandidateCheckout);
router.get("/billing/transactions", getCandidateBillingTransactions);
router.get("/billing/invoices/:transactionId", getCandidateInvoice);
router.post("/billing/transactions/:transactionId/refund", requestCandidateRefund);
router.post("/billing/transactions/:transactionId/reconcile", reconcileCandidatePayment);
router.post("/billing/cancellation", requestCandidateCancellation);

router.get("/me", getMyCandidateProfile);
router.patch("/me", updateMyCandidateProfile);

router.get("/resume", getCandidateResume);
router.post("/resume/ai", generateAiResumeDraft);
router.post("/resume/ats-score", scoreCandidateResume);
router.post("/resume/print-authorize", authorizeCandidateResumePrint);
router.post("/resume/upload", uploadResumeFile, uploadCandidateResume);
router.delete("/resume", deleteCandidateResume);
router.post("/career-tools/cover-letter", generateCandidateCoverLetter);
router.post("/career-tools/interview-prep", generateCandidateInterviewPrep);
router.post("/career-tools/guidance", generateCandidateCareerGuidance);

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

export default router;


