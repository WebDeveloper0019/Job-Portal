import express from "express";
import {
  getMyApplicationById,
  getMyApplications,
  updateMyInterviewCoordination,
  updateMyPlacementOutcome,
  withdrawMyApplication,
} from "../controllers/applicationController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("candidate"));

router.get("/candidate/applications", getMyApplications);
router.get("/candidate/applications/:applicationId", getMyApplicationById);
router.patch("/candidate/applications/:applicationId/withdraw", withdrawMyApplication);
router.patch("/candidate/applications/:applicationId/placement-outcome", updateMyPlacementOutcome);
router.patch("/candidate/applications/:applicationId/interview-coordination", updateMyInterviewCoordination);

export default router;
