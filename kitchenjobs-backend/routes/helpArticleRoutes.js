import express from "express";
import { answerSupportAssistant, getPublishedHelpArticle, getPublishedHelpArticles } from "../controllers/helpArticleController.js";

const router = express.Router();
router.get("/", getPublishedHelpArticles);
router.post("/assistant", answerSupportAssistant);
router.get("/:slug", getPublishedHelpArticle);
export default router;
