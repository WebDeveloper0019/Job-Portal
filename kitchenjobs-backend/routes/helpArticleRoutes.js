import express from "express";
import { getPublishedHelpArticle, getPublishedHelpArticles } from "../controllers/helpArticleController.js";

const router = express.Router();
router.get("/", getPublishedHelpArticles);
router.get("/:slug", getPublishedHelpArticle);
export default router;
