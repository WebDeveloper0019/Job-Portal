import express from "express";
import { applyToJob } from "../controllers/applicationController.js";
import {
  getJobBySlug,
  getJobs,
  getPublicJobSitemap,
} from "../controllers/jobController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", getJobs);
router.get("/sitemap", getPublicJobSitemap);
router.post("/:jobId/apply", protect, allowRoles("candidate"), applyToJob);
router.get("/:slug", getJobBySlug);

export default router;
