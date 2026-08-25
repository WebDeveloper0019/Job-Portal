import express from "express";
import { getFeaturedPromotion } from "../controllers/promotionCouponController.js";

const router = express.Router();
router.get("/featured", getFeaturedPromotion);
export default router;
