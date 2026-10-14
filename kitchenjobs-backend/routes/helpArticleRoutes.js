import express from "express";
import { answerSupportAssistant, getPublishedHelpArticle, getPublishedHelpArticles, submitHelpArticleFeedback } from "../controllers/helpArticleController.js";

const router = express.Router();
router.get("/", getPublishedHelpArticles);
router.post("/assistant", answerSupportAssistant);
router.post("/:slug/helpful", submitHelpArticleFeedback);
router.get("/:slug", getPublishedHelpArticle);
export default router;
