import express from "express";
import { protectAdmin } from "../middlewares/auth.middleware.js";
import { requireAdminAccess, requireAdminEditor } from "../middlewares/adminAccess.middleware.js";
import { addAdminSupportMessage, createAdminHelpArticle, getAdminHelpArticle, getAdminHelpArticles, getAdminSupportAgents, getAdminSupportTicket, getAdminSupportTickets, updateAdminHelpArticle, updateAdminSupportTicket, uploadAdminHelpArticleImage } from "../controllers/supportAdminController.js";
import { uploadBlogCoverImageFile, uploadSupportAttachmentFiles } from "../middlewares/uploadMiddleware.js";

const router = express.Router();
router.use(protectAdmin, requireAdminAccess("support"), requireAdminEditor);
router.get("/tickets", getAdminSupportTickets);
router.get("/agents", getAdminSupportAgents);
router.get("/tickets/:ticketId", getAdminSupportTicket);
router.patch("/tickets/:ticketId", updateAdminSupportTicket);
router.post("/tickets/:ticketId/messages", uploadSupportAttachmentFiles, addAdminSupportMessage);
router.get("/articles", getAdminHelpArticles);
router.post("/articles/image", uploadBlogCoverImageFile, uploadAdminHelpArticleImage);
router.post("/articles", createAdminHelpArticle);
router.get("/articles/:articleId", getAdminHelpArticle);
router.patch("/articles/:articleId", updateAdminHelpArticle);
export default router;
