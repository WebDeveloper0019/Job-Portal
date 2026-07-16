import express from "express";
import { subscribeNewsletter, unsubscribeNewsletter } from "../controllers/newsletterController.js";

const router = express.Router();
router.post("/subscribe", subscribeNewsletter);
router.get("/unsubscribe/:token", unsubscribeNewsletter);
router.post("/unsubscribe/:token", unsubscribeNewsletter);
export default router;
