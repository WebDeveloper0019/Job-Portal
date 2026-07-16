import express from "express";
import { trackJobAlertClick, unsubscribeJobAlertEmail } from "../controllers/jobAlertController.js";
const router = express.Router();
router.get("/track/:token", trackJobAlertClick);
router.get("/unsubscribe/:token", unsubscribeJobAlertEmail);
router.post("/unsubscribe/:token", unsubscribeJobAlertEmail);
export default router;
