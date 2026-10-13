import HelpArticle from "../models/HelpArticle.js";
import SupportTicket from "../models/SupportTicket.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { buildR2Key, uploadBufferToR2 } from "../utils/r2Storage.js";
import { storeSupportAttachments, withSupportAttachmentUrls } from "../utils/supportAttachments.js";
import { notifySupportCustomer } from "../utils/supportNotifications.js";

const clean = (value, max) => String(value || "").trim().slice(0, max);
const safeRegex = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const articleFields = ["title", "slug", "summary", "content", "category", "audience", "status", "keywords", "faqs", "coverImage", "seo", "relatedArticles", "lastReviewedAt"];
const articlePayload = (body = {}) => Object.fromEntries(articleFields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));

export const getAdminSupportTickets = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const query = {};
  if (req.query.status) query.status = req.query.status;
  if (req.query.accountType) query.accountType = req.query.accountType;
  if (req.query.q) {
    const pattern = new RegExp(safeRegex(clean(req.query.q, 100)), "i");
    query.$or = [{ ticketNumber: pattern }, { subject: pattern }, { description: pattern }];
  }
  const [tickets, total] = await Promise.all([
    SupportTicket.find(query).select("ticketNumber user accountType category subject impact priority status assignedTo firstRespondedAt resolvedAt closedAt lastCustomerMessageAt lastSupportMessageAt createdAt updatedAt").populate("user", "name email role").populate("assignedTo", "name email").sort({ priority: -1, updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SupportTicket.countDocuments(query),
  ]);
  res.json({ success: true, data: { tickets, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
});

export const getAdminSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.ticketId).select("+messages.attachments.key").populate("user", "name email phone role").populate("assignedTo", "name email");
  if (!ticket) throw new ApiError(404, "Support request not found.");
  res.json({ success: true, data: { ticket: await withSupportAttachmentUrls(ticket) } });
});

export const updateAdminSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await SupportTicket.findById(req.params.ticketId).select("+messages.attachments.key");
  if (!ticket) throw new ApiError(404, "Support request not found.");
  const previousStatus = ticket.status;
  const statuses = ["new", "in_progress", "waiting_on_user", "waiting_on_support", "resolved", "closed", "spam"];
  const priorities = ["normal", "high", "urgent"];
  if (req.body.status && statuses.includes(req.body.status)) {
    ticket.status = req.body.status;
    if (req.body.status === "resolved") ticket.resolvedAt = new Date();
    if (req.body.status === "closed") ticket.closedAt = new Date();
  }
  if (req.body.priority && priorities.includes(req.body.priority)) ticket.priority = req.body.priority;
  if (req.body.assignToMe === true) ticket.assignedTo = req.user._id;
  if (req.body.assignToMe === false) ticket.assignedTo = undefined;
  await ticket.save();
  if (ticket.status !== previousStatus && ticket.status !== "spam") {
    await ticket.populate("user", "name email");
    await notifySupportCustomer({
      ticket,
      user: ticket.user,
      kind: "status",
      marker: `${ticket.status}-${ticket.updatedAt.getTime()}`,
    });
  }
  res.json({ success: true, message: "Support request updated.", data: { ticket: await withSupportAttachmentUrls(ticket) } });
});

export const addAdminSupportMessage = asyncHandler(async (req, res) => {
  const body = clean(req.body.message, 5000);
  if (body.length < 2) throw new ApiError(400, "Write a message before sending.");
  const ticket = await SupportTicket.findById(req.params.ticketId).select("+messages.attachments.key");
  if (!ticket) throw new ApiError(404, "Support request not found.");
  const internal = req.body.internal === true || req.body.internal === "true";
  const attachments = await storeSupportAttachments({ files: req.files, ticketId: ticket._id, uploaderId: req.user._id });
  ticket.messages.push({ body, author: req.user._id, authorRole: "support", internal, attachments });
  ticket.assignedTo ||= req.user._id;
  if (!internal) {
    ticket.status = "waiting_on_user";
    ticket.firstRespondedAt ||= new Date();
    ticket.lastSupportMessageAt = new Date();
  }
  await ticket.save();
  if (!internal) {
    await ticket.populate("user", "name email");
    const latestMessage = ticket.messages[ticket.messages.length - 1];
    await notifySupportCustomer({
      ticket,
      user: ticket.user,
      kind: "reply",
      marker: latestMessage?._id,
    });
  }
  res.status(201).json({ success: true, message: internal ? "Internal note added." : "Reply sent.", data: { ticket: await withSupportAttachmentUrls(ticket) } });
});

export const getAdminHelpArticles = asyncHandler(async (req, res) => {
  const query = req.query.status ? { status: req.query.status } : {};
  const articles = await HelpArticle.find(query).sort({ updatedAt: -1 }).lean();
  res.json({ success: true, data: { articles } });
});

export const getAdminHelpArticle = asyncHandler(async (req, res) => {
  const article = await HelpArticle.findById(req.params.articleId).select("+revisions").lean();
  if (!article) throw new ApiError(404, "Help article not found.");
  res.json({ success: true, data: { article } });
});

export const createAdminHelpArticle = asyncHandler(async (req, res) => {
  const payload = { ...articlePayload(req.body), createdBy: req.user._id, updatedBy: req.user._id };
  if (payload.status === "published") payload.publishedAt = new Date();
  const article = await HelpArticle.create(payload);
  res.status(201).json({ success: true, message: "Help article created.", data: { article } });
});

export const updateAdminHelpArticle = asyncHandler(async (req, res) => {
  const article = await HelpArticle.findById(req.params.articleId).select("+revisions");
  if (!article) throw new ApiError(404, "Help article not found.");
  const wasPublished = article.status === "published";
  article.revisions.push({ title: article.title, summary: article.summary, content: article.content, status: article.status, savedBy: req.user._id });
  if (article.revisions.length > 20) article.revisions = article.revisions.slice(-20);
  Object.assign(article, articlePayload(req.body), { updatedBy: req.user._id });
  article.version = Number(article.version || 1) + 1;
  if (!wasPublished && article.status === "published") article.publishedAt = new Date();
  await article.save();
  res.json({ success: true, message: "Help article updated.", data: { article } });
});

export const uploadAdminHelpArticleImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please select an article image.");
  const key = buildR2Key({ folder: "support/article-images", ownerId: req.user._id, originalName: req.file.originalname });
  const uploaded = await uploadBufferToR2({
    key,
    buffer: req.file.buffer,
    contentType: req.file.mimetype,
    isPublic: true,
    cacheControl: "public, max-age=31536000, immutable",
    metadata: { uploadedBy: String(req.user._id), purpose: "help-article" },
  });
  res.status(201).json({ success: true, message: "Article image uploaded.", data: { image: { url: uploaded.url, key: uploaded.key } } });
});
