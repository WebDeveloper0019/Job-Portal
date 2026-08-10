import mongoose from "mongoose";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import CompanyMembership from "../models/CompanyMembership.js";
import HiringConversation from "../models/HiringConversation.js";
import HiringMessage from "../models/HiringMessage.js";
import CandidateAssignment from "../models/CandidateAssignment.js";
import OfferLetter from "../models/OfferLetter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "../utils/createNotification.js";
import { membershipCanAccessJob } from "../utils/companyWorkspace.js";
import { assertApplicationTransition } from "../utils/applicationStateMachine.js";
import { buildR2Key, getR2SignedUrl, uploadBufferToR2 } from "../utils/r2Storage.js";

const cleanText = (value, maxLength) =>
  String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, maxLength);

const cleanHttpsUrl = (value) => {
  const raw = cleanText(value, 500);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
};

const getApplication = async (applicationId) => {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new ApiError(400, "Application id is invalid.");
  }
  const application = await Application.findById(applicationId).lean();
  if (!application) throw new ApiError(404, "Application not found.");
  return application;
};

const getRecruiterApplication = async (applicationId, userId, permission = "application:view") => {
  const application = await getApplication(applicationId);
  const job = await Job.findById(application.job).lean();
  if (!job) throw new ApiError(404, "Application not found.");

  if (job.companyId) {
    const membership = await CompanyMembership.findOne({
      company: job.companyId,
      user: userId,
      status: "active",
    }).lean();
    if (!membershipCanAccessJob(membership, job, permission)) {
      throw new ApiError(404, "Application not found.");
    }
  } else if (String(application.recruiter) !== String(userId)) {
    throw new ApiError(404, "Application not found.");
  }
  return { application, job };
};

const getCandidateApplication = async (applicationId, userId) => {
  const application = await getApplication(applicationId);
  if (String(application.candidateUser) !== String(userId)) {
    throw new ApiError(404, "Application not found.");
  }
  const job = await Job.findById(application.job).lean();
  return { application, job };
};

const getOrCreateConversation = ({ application, recruiterUser }) =>
  HiringConversation.findOneAndUpdate(
    { application: application._id },
    {
      $setOnInsert: {
        application: application._id,
        job: application.job,
        recruiterUser,
        candidateUser: application.candidateUser,
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

const withAssignmentAttachmentUrls = async (assignments = []) =>
  Promise.all(
    assignments.map(async (assignment) => {
      if (!assignment.attachment?.key) return assignment;
      return {
        ...assignment,
        attachment: {
          ...assignment.attachment,
          url: await getR2SignedUrl(assignment.attachment.key, 60 * 10, {
            responseContentDisposition: `inline; filename="${assignment.attachment.originalName || "assignment"}"`,
            responseContentType: assignment.attachment.fileType || "application/octet-stream",
          }),
        },
      };
    })
  );

const buildWorkspace = async (applicationId) => {
  const [conversation, assignments, offer] = await Promise.all([
    HiringConversation.findOne({ application: applicationId }).lean(),
    CandidateAssignment.find({ application: applicationId }).sort({ createdAt: -1 }).lean(),
    OfferLetter.findOne({ application: applicationId }).lean(),
  ]);
  const signedAssignments = await withAssignmentAttachmentUrls(assignments);
  const messages = conversation
    ? await HiringMessage.find({ conversation: conversation._id })
        .sort({ createdAt: 1 })
        .limit(200)
        .lean()
    : [];
  return { conversation, messages, assignments: signedAssignments, offer };
};

export const getRecruiterHiringWorkspace = asyncHandler(async (req, res) => {
  const { application } = await getRecruiterApplication(
    req.params.applicationId,
    req.user._id
  );
  const workspace = await buildWorkspace(application._id);
  if (workspace.conversation?.recruiterUnreadCount) {
    await Promise.all([
      HiringMessage.updateMany(
        { conversation: workspace.conversation._id, senderRole: "candidate", readAt: null },
        { $set: { readAt: new Date() } }
      ),
      HiringConversation.updateOne(
        { _id: workspace.conversation._id },
        { $set: { recruiterUnreadCount: 0 } }
      ),
    ]);
  }
  res.status(200).json({ success: true, data: workspace });
});

export const getRecruiterHiringInbox = asyncHandler(async (req, res) => {
  const conversations = await HiringConversation.find({ recruiterUser: req.user._id })
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(100)
    .lean();
  const applicationIds = conversations.map((item) => item.application);
  const [applications, lastMessages] = await Promise.all([
    Application.find({ _id: { $in: applicationIds } })
      .select("jobSnapshot candidateSnapshot status appliedAt")
      .lean(),
    HiringMessage.aggregate([
      { $match: { conversation: { $in: conversations.map((item) => item._id) } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$conversation", message: { $first: "$$ROOT" } } },
    ]),
  ]);
  const applicationMap = new Map(applications.map((item) => [String(item._id), item]));
  const messageMap = new Map(lastMessages.map((item) => [String(item._id), item.message]));
  res.status(200).json({
    success: true,
    data: {
      conversations: conversations.map((conversation) => ({
        ...conversation,
        application: applicationMap.get(String(conversation.application)) || null,
        lastMessage: messageMap.get(String(conversation._id)) || null,
      })),
    },
  });
});

export const sendRecruiterHiringMessage = asyncHandler(async (req, res) => {
  const { application } = await getRecruiterApplication(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );
  const body = cleanText(req.body?.body, 3000);
  if (!body) throw new ApiError(400, "Message cannot be empty.");
  const conversation = await getOrCreateConversation({
    application,
    recruiterUser: req.user._id,
  });
  const message = await HiringMessage.create({
    conversation: conversation._id,
    sender: req.user._id,
    senderRole: "recruiter",
    body,
  });
  await HiringConversation.updateOne(
    { _id: conversation._id },
    { $set: { lastMessageAt: message.createdAt }, $inc: { candidateUnreadCount: 1 } }
  );
  await createNotification({
    recipient: application.candidateUser,
    type: "hiring_message",
    title: `New message about ${application.jobSnapshot?.title || "your application"}`,
    message: body.slice(0, 300),
    entityType: "application",
    entityId: application._id,
    actionUrl: `/candidate/inbox?application=${application._id}`,
  });
  res.status(201).json({ success: true, message: "Message sent.", data: { message } });
});

export const createCandidateAssignment = asyncHandler(async (req, res) => {
  const { application } = await getRecruiterApplication(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );
  const title = cleanText(req.body?.title, 160);
  const instructions = cleanText(req.body?.instructions, 5000);
  if (!title || !instructions) {
    throw new ApiError(400, "Assignment title and instructions are required.");
  }
  const dueAt = req.body?.dueAt ? new Date(req.body.dueAt) : undefined;
  if (dueAt && (!Number.isFinite(dueAt.getTime()) || dueAt <= new Date())) {
    throw new ApiError(400, "Assignment due date must be in the future.");
  }
  let attachment;
  if (req.file) {
    const key = buildR2Key({
      folder: "assignments",
      ownerId: application._id,
      originalName: req.file.originalname,
    });
    const uploadedFile = await uploadBufferToR2({
      key,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      contentDisposition: `inline; filename="${req.file.originalname}"`,
      metadata: {
        applicationId: String(application._id),
        recruiterUserId: String(req.user._id),
        candidateUserId: String(application.candidateUser),
        originalName: req.file.originalname,
        securityScan: req.file.securityScan || "unknown",
      },
    });
    attachment = {
      key: uploadedFile.key,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };
  }
  const assignment = await CandidateAssignment.create({
    application: application._id,
    job: application.job,
    recruiterUser: req.user._id,
    candidateUser: application.candidateUser,
    title,
    instructions,
    dueAt,
    attachment,
  });
  await createNotification({
    recipient: application.candidateUser,
    type: "candidate_assignment",
    title: `New assignment: ${title}`,
    message: `Complete this assignment for ${application.jobSnapshot?.title || "your application"}.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: `/candidate/inbox?application=${application._id}`,
  });
  res.status(201).json({ success: true, message: "Assignment sent.", data: { assignment } });
});

export const reviewCandidateAssignment = asyncHandler(async (req, res) => {
  const assignment = await CandidateAssignment.findById(req.params.assignmentId);
  if (!assignment) throw new ApiError(404, "Assignment not found.");
  await getRecruiterApplication(assignment.application, req.user._id, "application:manage");
  assignment.status = req.body?.close ? "closed" : "reviewed";
  assignment.review = {
    rating: Math.min(Math.max(Number(req.body?.rating) || 0, 0), 5),
    notes: cleanText(req.body?.notes, 2000),
    reviewedAt: new Date(),
    reviewedBy: req.user._id,
  };
  await assignment.save();
  res.status(200).json({ success: true, message: "Assignment reviewed.", data: { assignment } });
});

export const createOrUpdateOfferLetter = asyncHandler(async (req, res) => {
  const { application } = await getRecruiterApplication(
    req.params.applicationId,
    req.user._id,
    "application:manage"
  );
  const title = cleanText(req.body?.title, 180);
  const terms = cleanText(req.body?.terms, 8000);
  if (!title || !terms) throw new ApiError(400, "Offer title and terms are required.");
  if (application.status !== "offer") {
    assertApplicationTransition(application.status, "offer", {
      offer: { title, terms },
    });
  }
  const expiresAt = req.body?.expiresAt ? new Date(req.body.expiresAt) : undefined;
  if (expiresAt && (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date())) {
    throw new ApiError(400, "Offer expiry must be in the future.");
  }
  const offer = await OfferLetter.findOneAndUpdate(
    { application: application._id },
    {
      $set: {
        job: application.job,
        recruiterUser: req.user._id,
        candidateUser: application.candidateUser,
        title,
        terms,
        salaryAmount: Math.max(Number(req.body?.salaryAmount) || 0, 0),
        salaryPeriod: ["monthly", "yearly", "daily", "hourly"].includes(req.body?.salaryPeriod)
          ? req.body.salaryPeriod
          : "monthly",
        startDate: req.body?.startDate || undefined,
        expiresAt,
        status: "sent",
        sentAt: new Date(),
      },
    },
    { new: true, upsert: true, runValidators: true }
  );
  if (application.status !== "offer") {
    await Application.updateOne(
      { _id: application._id },
      {
        $set: { status: "offer", "recruiterActivity.lastActionAt": new Date(), "recruiterActivity.lastActionLabel": "Offer sent" },
        $push: { timeline: { status: "offer", label: "Offer sent", at: new Date(), by: req.user._id } },
      }
    );
  }
  await createNotification({
    recipient: application.candidateUser,
    type: "offer_letter",
    title: `Offer received: ${title}`,
    message: `Review and respond to your offer for ${application.jobSnapshot?.title || "the role"}.`,
    entityType: "application",
    entityId: application._id,
    actionUrl: `/candidate/inbox?application=${application._id}`,
  });
  res.status(200).json({ success: true, message: "Offer sent.", data: { offer } });
});

export const getCandidateHiringInbox = asyncHandler(async (req, res) => {
  const applications = await Application.find({ candidateUser: req.user._id })
    .select("status jobSnapshot appliedAt")
    .sort({ appliedAt: -1 })
    .limit(100)
    .lean();
  const applicationIds = applications.map((item) => item._id);
  const [conversations, assignments, offers] = await Promise.all([
    HiringConversation.find({ application: { $in: applicationIds } }).sort({ lastMessageAt: -1 }).lean(),
    CandidateAssignment.find({ application: { $in: applicationIds } }).sort({ createdAt: -1 }).lean(),
    OfferLetter.find({ application: { $in: applicationIds } }).sort({ sentAt: -1 }).lean(),
  ]);
  res.status(200).json({
    success: true,
    data: { applications, conversations, assignments, offers },
  });
});

export const getCandidateHiringWorkspace = asyncHandler(async (req, res) => {
  const { application } = await getCandidateApplication(req.params.applicationId, req.user._id);
  const workspace = await buildWorkspace(application._id);
  if (workspace.conversation?.candidateUnreadCount) {
    await Promise.all([
      HiringMessage.updateMany(
        { conversation: workspace.conversation._id, senderRole: "recruiter", readAt: null },
        { $set: { readAt: new Date() } }
      ),
      HiringConversation.updateOne(
        { _id: workspace.conversation._id },
        { $set: { candidateUnreadCount: 0 } }
      ),
    ]);
  }
  res.status(200).json({ success: true, data: workspace });
});

export const sendCandidateHiringMessage = asyncHandler(async (req, res) => {
  const { application } = await getCandidateApplication(req.params.applicationId, req.user._id);
  const body = cleanText(req.body?.body, 3000);
  if (!body) throw new ApiError(400, "Message cannot be empty.");
  const conversation = await HiringConversation.findOne({ application: application._id });
  if (!conversation) throw new ApiError(409, "The recruiter must start this conversation.");
  const message = await HiringMessage.create({
    conversation: conversation._id,
    sender: req.user._id,
    senderRole: "candidate",
    body,
  });
  await HiringConversation.updateOne(
    { _id: conversation._id },
    { $set: { lastMessageAt: message.createdAt }, $inc: { recruiterUnreadCount: 1 } }
  );
  await createNotification({
    recipient: conversation.recruiterUser,
    type: "hiring_message",
    title: `Candidate replied about ${application.jobSnapshot?.title || "an application"}`,
    message: body.slice(0, 300),
    entityType: "application",
    entityId: application._id,
    actionUrl: `/recruiter/applications/${application._id}`,
  });
  res.status(201).json({ success: true, message: "Message sent.", data: { message } });
});

export const submitCandidateAssignment = asyncHandler(async (req, res) => {
  const assignment = await CandidateAssignment.findOne({
    _id: req.params.assignmentId,
    candidateUser: req.user._id,
  });
  if (!assignment) throw new ApiError(404, "Assignment not found.");
  if (!["assigned", "submitted"].includes(assignment.status)) {
    throw new ApiError(409, "This assignment is no longer accepting submissions.");
  }
  const response = cleanText(req.body?.response, 5000);
  const link = cleanHttpsUrl(req.body?.link);
  if (!response && !link) throw new ApiError(400, "Add a response or an HTTPS submission link.");
  assignment.status = "submitted";
  assignment.submission = { response, link, submittedAt: new Date() };
  await assignment.save();
  await createNotification({
    recipient: assignment.recruiterUser,
    type: "candidate_assignment",
    title: `Assignment submitted: ${assignment.title}`,
    message: "The candidate has submitted the requested assignment.",
    entityType: "application",
    entityId: assignment.application,
    actionUrl: `/recruiter/applications/${assignment.application}`,
  });
  res.status(200).json({ success: true, message: "Assignment submitted.", data: { assignment } });
});

export const respondToOfferLetter = asyncHandler(async (req, res) => {
  const offer = await OfferLetter.findOne({
    _id: req.params.offerId,
    candidateUser: req.user._id,
  });
  if (!offer) throw new ApiError(404, "Offer not found.");
  if (offer.status !== "sent") throw new ApiError(409, "This offer has already been answered.");
  if (offer.expiresAt && offer.expiresAt <= new Date()) {
    offer.status = "expired";
    await offer.save();
    throw new ApiError(409, "This offer has expired.");
  }
  const decision = req.body?.decision;
  if (!["accepted", "declined"].includes(decision)) {
    throw new ApiError(400, "Choose accepted or declined.");
  }
  offer.status = decision;
  offer.respondedAt = new Date();
  offer.responseNote = cleanText(req.body?.note, 1000);
  await offer.save();
  await Application.updateOne(
    { _id: offer.application },
    {
      $set: { status: decision === "accepted" ? "hired" : "rejected" },
      $push: {
        timeline: {
          status: decision === "accepted" ? "hired" : "rejected",
          label: decision === "accepted" ? "Offer accepted" : "Offer declined",
          at: new Date(),
          by: req.user._id,
        },
      },
    }
  );
  await createNotification({
    recipient: offer.recruiterUser,
    type: "offer_letter",
    title: `Offer ${decision}`,
    message: `The candidate has ${decision} the offer.`,
    entityType: "application",
    entityId: offer.application,
    actionUrl: `/recruiter/applications/${offer.application}`,
  });
  res.status(200).json({ success: true, message: `Offer ${decision}.`, data: { offer } });
});
