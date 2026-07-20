import express from "express";
import {
  confirmRecruiterCheckoutSession,
  createRecruiterCheckoutSession,
  getRecruiterBillingInvoice,
  getRecruiterBillingTransactions,
  requestRecruiterPlanCancellation,
  requestRecruiterTransactionRefund,
} from "../controllers/recruiterBillingController.js";
import {
  downloadRecruiterCandidateResume,
  markRecruiterCandidateViewed,
  saveRecruiterCandidate,
  searchRecruiterCandidates,
  unlockRecruiterCandidate,
  updateRecruiterCandidateMeta,
} from "../controllers/recruiterCandidateController.js";
import {
  closeRecruiterJob,
  createRecruiterEmploymentEndorsement,
  createRecruiterJob,
  deleteRecruiterCompanyLogo,
  deleteRecruiterVerificationDocument,
  getRecruiterAnalytics,
  getRecruiterApplicationAiInsights,
  getRecruiterDashboard,
  getRecruiterAtsPipeline,
  getRecruiterApplicationById,
  getRecruiterEmploymentEndorsements,
  getRecruiterInterviews,
  getRecruiterJobAiRanking,
  getRecruiterJobApplications,
  getRecruiterVerification,
  getMyRecruiterJobById,
  getMyRecruiterJobs,
  getMyRecruiterProfile,
  manageRecruiterApplicationInterview,
  updateRecruiterApplicationStatus,
  updateRecruiterJobFeaturedStatus,
  updateMyRecruiterProfile,
  updateRecruiterJob,
  submitRecruiterVerification,
  uploadRecruiterCompanyLogo,
  uploadRecruiterVerificationDocument,
  verifyRecruiterGstin,
} from "../controllers/recruiterController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";
import { valkeyRateLimit } from "../middlewares/valkeyRateLimit.js";
import { scheduleRecruiterAccountDeletion } from "../controllers/accountDeletionController.js";
import {
  uploadAvatarFile,
  uploadVerificationDocumentFile,
} from "../middlewares/uploadMiddleware.js";

const router = express.Router();
const gstVerificationLimiter = valkeyRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "recruiter-gst-verification",
  requireDistributed: true,
  message: "Too many GST verification attempts. Try again in 15 minutes.",
  keyGenerator: (req) => String(req.user?._id || req.ip || "unknown"),
});

router.use(protect);
router.use(allowRoles("recruiter"));
router.delete("/account", scheduleRecruiterAccountDeletion);
router.use("/billing", valkeyRateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  keyPrefix: "recruiter-billing",
  requireDistributed: true,
  message: "Too many billing requests. Please wait before trying again.",
  keyGenerator: (req) => String(req.user?._id || req.ip || "unknown"),
}));

router.get("/dashboard", getRecruiterDashboard);
router.get("/analytics", getRecruiterAnalytics);
router.get("/ats/pipeline", getRecruiterAtsPipeline);
router.get("/endorsements", getRecruiterEmploymentEndorsements);
router.post("/endorsements", createRecruiterEmploymentEndorsement);

router.post("/billing/checkout", createRecruiterCheckoutSession);
router.post("/billing/confirm", confirmRecruiterCheckoutSession);
router.get("/billing/transactions", getRecruiterBillingTransactions);
router.get("/billing/invoices/:transactionId", getRecruiterBillingInvoice);
router.post("/billing/transactions/:transactionId/refund", requestRecruiterTransactionRefund);
router.post("/billing/cancellation-request", requestRecruiterPlanCancellation);

router.get("/candidates", searchRecruiterCandidates);
router.post("/candidates/:candidateId/view", markRecruiterCandidateViewed);
router.post("/candidates/:candidateId/save", saveRecruiterCandidate);
router.patch("/candidates/:candidateId/meta", updateRecruiterCandidateMeta);
router.post("/candidates/:candidateId/unlock", unlockRecruiterCandidate);
router.post(
  "/candidates/:candidateId/resume-download",
  downloadRecruiterCandidateResume
);

router.get("/profile", getMyRecruiterProfile);
router.patch("/profile", updateMyRecruiterProfile);
router.post("/company-logo/upload", uploadAvatarFile, uploadRecruiterCompanyLogo);
router.delete("/company-logo", deleteRecruiterCompanyLogo);

router.get("/verification", getRecruiterVerification);
router.post(
  "/verification/gstin",
  gstVerificationLimiter,
  verifyRecruiterGstin
);
router.post(
  "/verification/documents",
  uploadVerificationDocumentFile,
  uploadRecruiterVerificationDocument
);
router.delete(
  "/verification/documents/:documentId",
  deleteRecruiterVerificationDocument
);
router.post("/verification/submit", submitRecruiterVerification);

router.get("/jobs", getMyRecruiterJobs);
router.post("/jobs", createRecruiterJob);
router.get("/jobs/:jobId", getMyRecruiterJobById);
router.patch("/jobs/:jobId", updateRecruiterJob);
router.patch("/jobs/:jobId/close", closeRecruiterJob);
router.patch("/jobs/:jobId/featured", updateRecruiterJobFeaturedStatus);
router.get("/jobs/:jobId/ai-ranking", getRecruiterJobAiRanking);
router.get("/jobs/:jobId/applications", getRecruiterJobApplications);

router.get("/interviews", getRecruiterInterviews);
router.get("/applications/:applicationId", getRecruiterApplicationById);
router.get("/applications/:applicationId/ai-insights", getRecruiterApplicationAiInsights);
router.patch("/applications/:applicationId/status", updateRecruiterApplicationStatus);
router.patch(
  "/applications/:applicationId/interview",
  manageRecruiterApplicationInterview
);

export default router;
