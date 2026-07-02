import express from "express";
import {
  confirmRecruiterCheckoutSession,
  createRecruiterCheckoutSession,
  getRecruiterBillingTransactions,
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
  createRecruiterJob,
  deleteRecruiterCompanyLogo,
  deleteRecruiterVerificationDocument,
  getRecruiterAnalytics,
  getRecruiterDashboard,
  getRecruiterAtsPipeline,
  getRecruiterApplicationById,
  getRecruiterInterviews,
  getRecruiterJobApplications,
  getRecruiterVerification,
  getMyRecruiterJobById,
  getMyRecruiterJobs,
  getMyRecruiterProfile,
  manageRecruiterApplicationInterview,
  updateRecruiterApplicationStatus,
  updateMyRecruiterProfile,
  updateRecruiterJob,
  submitRecruiterVerification,
  uploadRecruiterCompanyLogo,
  uploadRecruiterVerificationDocument,
} from "../controllers/recruiterController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";
import {
  uploadAvatarFile,
  uploadVerificationDocumentFile,
} from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("recruiter"));

router.get("/dashboard", getRecruiterDashboard);
router.get("/analytics", getRecruiterAnalytics);
router.get("/ats/pipeline", getRecruiterAtsPipeline);

router.post("/billing/checkout", createRecruiterCheckoutSession);
router.post("/billing/confirm", confirmRecruiterCheckoutSession);
router.get("/billing/transactions", getRecruiterBillingTransactions);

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
router.get("/jobs/:jobId/applications", getRecruiterJobApplications);

router.get("/interviews", getRecruiterInterviews);
router.get("/applications/:applicationId", getRecruiterApplicationById);
router.patch("/applications/:applicationId/status", updateRecruiterApplicationStatus);
router.patch(
  "/applications/:applicationId/interview",
  manageRecruiterApplicationInterview
);

export default router;
