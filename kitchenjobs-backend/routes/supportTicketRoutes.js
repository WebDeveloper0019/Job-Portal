import express from "express";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";
import { closeMySupportTicket, createSupportTicket, getMySupportTicket, getMySupportTickets, rateMySupportTicket, reopenMySupportTicket, replyToMySupportTicket } from "../controllers/supportTicketController.js";
import { uploadSupportAttachmentFiles } from "../middlewares/uploadMiddleware.js";

const router = express.Router();
router.use(protect, allowRoles("candidate", "recruiter"));
router.get("/tickets", getMySupportTickets);
router.post("/tickets", uploadSupportAttachmentFiles, createSupportTicket);
router.get("/tickets/:ticketId", getMySupportTicket);
router.post("/tickets/:ticketId/replies", uploadSupportAttachmentFiles, replyToMySupportTicket);
router.patch("/tickets/:ticketId/close", closeMySupportTicket);
router.patch("/tickets/:ticketId/reopen", reopenMySupportTicket);
router.post("/tickets/:ticketId/rating", rateMySupportTicket);
export default router;
