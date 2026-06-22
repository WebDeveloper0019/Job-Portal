import express from "express";
import {
  getMyApplicationById,
  getMyApplications,
} from "../controllers/applicationController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("candidate"));

router.get("/candidate/applications", getMyApplications);
router.get("/candidate/applications/:applicationId", getMyApplicationById);

export default router;
