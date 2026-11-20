import express from "express";
import { protect, allowRoles } from "../middlewares/auth.middleware.js";
import { uploadSupportAttachmentFiles } from "../middlewares/uploadMiddleware.js";
import {
  appealSafetyDecision,
  createSafetyReport,
  getMySafetyReports,
  getSafetyEvidenceAttachment,
} from "../controllers/trustSafetyController.js";

const router = express.Router();

router.use(protect, allowRoles("candidate", "recruiter"));
router.get("/reports", getMySafetyReports);
router.post("/reports", uploadSupportAttachmentFiles, createSafetyReport);
router.post("/reports/:reportId/appeal", appealSafetyDecision);
router.get("/reports/:reportId/attachments/:attachmentId", getSafetyEvidenceAttachment);

export default router;
