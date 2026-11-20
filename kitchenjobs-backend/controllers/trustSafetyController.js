import mongoose from "mongoose";
import Complaint from "../models/Complaint.js";
import Job from "../models/Job.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { buildR2Key, getR2SignedUrl, uploadBufferToR2 } from "../utils/r2Storage.js";
import { REPORT_CATEGORIES, normalizeReportText } from "../utils/trustSafety.js";

const REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;

const buildSubject = (category, label) =>
  `${category.replaceAll("_", " ")}: ${String(label || "Safety report").slice(0, 100)}`;

const formatMyReport = (report, viewerId) => ({
  id: report._id,
  entityType: report.entityType,
  entityId: report.entityId,
  category: report.category,
  subject: report.subject,
  status: report.status,
  publicReason: report.publicReason || "",
  decision: report.decision || {},
  appeal: report.appeal?.submittedAt
    ? { submittedAt: report.appeal.submittedAt, outcome: report.appeal.outcome }
    : null,
  createdAt: report.createdAt,
  updatedAt: report.updatedAt,
  canAppeal:
    String(report.againstUser || "") === String(viewerId || "") &&
    ["resolved", "dismissed"].includes(report.status) &&
    Boolean(report.decision?.decidedAt) &&
    !report.appeal?.submittedAt,
});

export const createSafetyReport = asyncHandler(async (req, res) => {
  const entityType = String(req.body?.entityType || "job").trim();
  const entityId = String(req.body?.entityId || "").trim();
  const category = String(req.body?.category || "").trim();
  const message = normalizeReportText(req.body?.message, 2000);

  if (entityType !== "job" || !mongoose.isValidObjectId(entityId)) {
    throw new ApiError(400, "Choose a valid job or internship to report.");
  }
  if (!REPORT_CATEGORIES.includes(category)) {
    throw new ApiError(400, "Choose a valid report reason.");
  }
  if (message.length < 10) {
    throw new ApiError(400, "Please explain the concern in at least 10 characters.");
  }

  const job = await Job.findById(entityId)
    .select("title company postedBy riskAssessment status moderationStatus")
    .lean();
  if (!job) throw new ApiError(404, "This job or internship is no longer available.");
  if (String(job.postedBy || "") === String(req.user._id)) {
    throw new ApiError(400, "You cannot report your own listing.");
  }

  const existing = await Complaint.findOne({
    complainant: req.user._id,
    entityType,
    entityId: job._id,
    category,
    createdAt: { $gte: new Date(Date.now() - REPORT_WINDOW_MS) },
  }).lean();
  if (existing) {
    throw new ApiError(409, "You already reported this concern. The safety team can see it.");
  }

  const attachments = [];
  for (const file of req.files || []) {
    const key = buildR2Key({
      folder: "trust-safety-evidence",
      ownerId: req.user._id,
      originalName: file.originalname,
    });
    await uploadBufferToR2({
      key,
      buffer: file.buffer,
      contentType: file.mimetype,
      access: "private",
      metadata: { owner: String(req.user._id), purpose: "trust-safety-evidence" },
    });
    attachments.push({ key, name: file.originalname, mimeType: file.mimetype, size: file.size });
  }

  const severity = ["payment_request", "fake_job", "harassment"].includes(category)
    ? "high"
    : "medium";
  const report = await Complaint.create({
    complainant: req.user._id,
    complainantName: req.user.name,
    complainantEmail: req.user.email,
    complainantPhone: req.user.phone,
    againstUser: job.postedBy,
    againstLabel: job.company?.name || "Recruiter",
    entityType,
    entityId: job._id,
    category,
    subject: buildSubject(category, job.title),
    message,
    severity,
    evidence: {
      job: job._id,
      snapshot: {
        title: job.title,
        company: job.company?.name || "",
        listingStatus: job.status,
        moderationStatus: job.moderationStatus,
      },
      automatedFindings: job.riskAssessment?.findings || [],
      attachments,
    },
    timeline: [{ action: "reported", label: "Safety report submitted", note: "Awaiting review.", by: req.user._id }],
  });

  res.status(201).json({
    success: true,
    message: "Report received. The KitchenJobs safety team will review it.",
    data: { report: formatMyReport(report, req.user._id) },
  });
});

export const getMySafetyReports = asyncHandler(async (req, res) => {
  const reports = await Complaint.find({
    $or: [{ complainant: req.user._id }, { againstUser: req.user._id }],
  }).sort({ createdAt: -1 }).limit(100).lean();
  res.status(200).json({ success: true, data: { reports: reports.map((report) => formatMyReport(report, req.user._id)) } });
});

export const appealSafetyDecision = asyncHandler(async (req, res) => {
  const message = normalizeReportText(req.body?.message, 2000);
  if (message.length < 20) throw new ApiError(400, "Explain the appeal in at least 20 characters.");

  const report = await Complaint.findOne({ _id: req.params.reportId, againstUser: req.user._id });
  if (!report) throw new ApiError(404, "Safety case not found.");
  if (!["resolved", "dismissed"].includes(report.status) || !report.decision?.decidedAt) {
    throw new ApiError(409, "This case does not currently have an appealable decision.");
  }
  if (report.appeal?.submittedAt) throw new ApiError(409, "An appeal has already been submitted.");

  report.status = "appeal_pending";
  report.appeal = { message, submittedBy: req.user._id, submittedAt: new Date() };
  report.timeline.push({ action: "appeal_submitted", label: "Appeal submitted", note: message, by: req.user._id });
  await report.save();

  res.status(200).json({ success: true, message: "Appeal submitted for a fresh admin review.", data: { report: formatMyReport(report, req.user._id) } });
});

export const getSafetyEvidenceAttachment = asyncHandler(async (req, res) => {
  const report = await Complaint.findOne({
    _id: req.params.reportId,
    $or: [{ complainant: req.user._id }, { againstUser: req.user._id }],
  }).lean();
  const attachment = report?.evidence?.attachments?.find(
    (item) => String(item._id) === String(req.params.attachmentId)
  );
  if (!attachment) throw new ApiError(404, "Evidence attachment not found.");
  const url = await getR2SignedUrl(attachment.key, 5 * 60, { access: "private" });
  res.status(200).json({ success: true, data: { url, expiresInSeconds: 300 } });
});
