import crypto from "node:crypto";
import SupportTicket from "../models/SupportTicket.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { storeSupportAttachments, withSupportAttachmentUrls } from "../utils/supportAttachments.js";
import { notifySupportCustomer } from "../utils/supportNotifications.js";
import { notifySupportTeam } from "../utils/supportTeamNotifications.js";
import { supportSlaFor } from "../utils/supportSla.js";

const categories = new Set(["account", "job_search", "application", "recruiting", "billing", "technical", "safety", "other"]);
const clean = (value, max) => String(value || "").trim().slice(0, max);
const makeTicketNumber = () => `KJS-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

const customerTicket = async (ticket) => {
  const value = ticket.toObject ? ticket.toObject() : ticket;
  return withSupportAttachmentUrls({
    ...value,
    messages: (value.messages || []).filter((message) => !message.internal),
  });
};

const ownedTicket = async (ticketId, userId) => {
  const ticket = await SupportTicket.findOne({ _id: ticketId, user: userId }).select("+messages.attachments.key");
  if (!ticket) throw new ApiError(404, "This support request could not be found.", { code: "SUPPORT_TICKET_NOT_FOUND" });
  return ticket;
};

export const createSupportTicket = asyncHandler(async (req, res) => {
  const category = clean(req.body.category, 40);
  const subject = clean(req.body.subject, 180);
  const description = clean(req.body.description, 5000);
  if (!categories.has(category) || subject.length < 5 || description.length < 20) {
    throw new ApiError(400, "Choose a category and provide a clear subject and description.", {
      code: "SUPPORT_TICKET_INVALID",
    });
  }
  const impact = ["low", "normal", "high"].includes(req.body.impact) ? req.body.impact : "normal";
  const now = new Date();
  const priority = impact === "high" ? "high" : "normal";
  const ticket = new SupportTicket({
    ticketNumber: makeTicketNumber(),
    user: req.user._id,
    accountType: req.user.role,
    category,
    subject,
    description,
    impact,
    priority,
    ...supportSlaFor(priority, now),
    relatedRecord: req.body.relatedRecord,
    lastCustomerMessageAt: now,
    messages: [],
  });
  const attachments = await storeSupportAttachments({ files: req.files, ticketId: ticket._id, uploaderId: req.user._id });
  ticket.messages.push({ body: description, author: req.user._id, authorRole: "customer", attachments, createdAt: now, updatedAt: now });
  await ticket.save();
  await notifySupportCustomer({ ticket, user: req.user, kind: "created", marker: ticket._id });
  await notifySupportTeam({ ticket, user: req.user, kind: "created" });
  res.status(201).json({ success: true, message: `Support request ${ticket.ticketNumber} created.`, data: { ticket: await customerTicket(ticket) } });
});

export const getMySupportTickets = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const query = { user: req.user._id };
  if (req.query.status) query.status = req.query.status;
  const [tickets, total] = await Promise.all([
    SupportTicket.find(query).select("ticketNumber category subject impact priority status updatedAt createdAt lastCustomerMessageAt lastSupportMessageAt").sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SupportTicket.countDocuments(query),
  ]);
  res.json({ success: true, data: { tickets, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
});

export const getMySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await ownedTicket(req.params.ticketId, req.user._id);
  await Notification.updateMany(
    { recipient: req.user._id, type: "support_ticket", entityId: ticket._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  res.json({ success: true, data: { ticket: await customerTicket(ticket) } });
});

export const replyToMySupportTicket = asyncHandler(async (req, res) => {
  const body = clean(req.body.message, 5000);
  if (body.length < 2) throw new ApiError(400, "Write a message before sending.", { code: "SUPPORT_MESSAGE_REQUIRED" });
  const ticket = await ownedTicket(req.params.ticketId, req.user._id);
  if (["closed", "spam"].includes(ticket.status)) throw new ApiError(409, "This request can no longer receive replies.", { code: "SUPPORT_TICKET_CLOSED" });
  const attachments = await storeSupportAttachments({ files: req.files, ticketId: ticket._id, uploaderId: req.user._id });
  ticket.messages.push({ body, author: req.user._id, authorRole: "customer", attachments });
  ticket.status = "waiting_on_support";
  ticket.lastCustomerMessageAt = new Date();
  await ticket.save();
  await notifySupportTeam({ ticket, user: req.user, kind: "reply" });
  res.status(201).json({ success: true, message: "Your reply was sent.", data: { ticket: await customerTicket(ticket) } });
});

export const closeMySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await ownedTicket(req.params.ticketId, req.user._id);
  ticket.status = "closed";
  ticket.closedAt = new Date();
  await ticket.save();
  res.json({ success: true, message: "Support request closed.", data: { ticket: await customerTicket(ticket) } });
});

export const reopenMySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await ownedTicket(req.params.ticketId, req.user._id);
  if (!["resolved", "closed"].includes(ticket.status)) throw new ApiError(409, "Only a resolved or closed request can be reopened.", { code: "SUPPORT_TICKET_NOT_CLOSED" });
  ticket.status = "waiting_on_support";
  ticket.resolvedAt = undefined;
  ticket.closedAt = undefined;
  ticket.lastCustomerMessageAt = new Date();
  await ticket.save();
  await notifySupportTeam({ ticket, user: req.user, kind: "reopened" });
  res.json({ success: true, message: "Support request reopened.", data: { ticket: await customerTicket(ticket) } });
});

export const rateMySupportTicket = asyncHandler(async (req, res) => {
  const ticket = await ownedTicket(req.params.ticketId, req.user._id);
  if (!["resolved", "closed"].includes(ticket.status)) {
    throw new ApiError(409, "You can rate support after the request is resolved.", { code: "SUPPORT_RATING_NOT_READY" });
  }
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, "Choose a rating from 1 to 5.", { code: "SUPPORT_RATING_INVALID" });
  }
  ticket.satisfaction = {
    rating,
    comment: clean(req.body.comment, 500),
    submittedAt: new Date(),
  };
  await ticket.save();
  res.json({ success: true, message: "Thank you for rating KitchenJobs Support.", data: { ticket: await customerTicket(ticket) } });
});
