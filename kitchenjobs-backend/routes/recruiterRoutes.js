import express from "express";
import {
  closeRecruiterJob,
  createRecruiterJob,
  deleteRecruiterCompanyLogo,
  deleteRecruiterVerificationDocument,
  getRecruiterDashboard,
  getRecruiterApplicationById,
  getRecruiterInterviews,
  getRecruiterJobApplications,
  getRecruiterVerification,
  getMyRecruiterJobById,
  getMyRecruiterJobs,
  getMyRecruiterProfile,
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

export default router;
