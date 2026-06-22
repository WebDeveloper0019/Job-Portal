import Recruiter from "../models/Recruiter.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "../utils/createNotification.js";

const formatRecruiterVerification = (recruiter) => ({
  id: recruiter._id,
  user: recruiter.user,
  companyName: recruiter.companyName,
  companyLogo: recruiter.companyLogo,
  businessType: recruiter.businessType,
  address: recruiter.address,
  verification: recruiter.verification,
  profileCompletion: recruiter.profileCompletion,
  createdAt: recruiter.createdAt,
  updatedAt: recruiter.updatedAt,
});

export const getRecruiterVerifications = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.status && req.query.status !== "all") {
    filter["verification.status"] = req.query.status;
  }

  if (req.query.keyword) {
    const keyword = new RegExp(req.query.keyword, "i");
    filter.$or = [
      { companyName: keyword },
      { "verification.companyLegalName": keyword },
      { "contactPerson.email": keyword },
      { "contactPerson.phone": keyword },
    ];
  }

  const [recruiters, total] = await Promise.all([
    Recruiter.find(filter)
      .populate("user", "name email phone role status")
      .sort({ "verification.submittedAt": -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Recruiter.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      recruiters: recruiters.map(formatRecruiterVerification),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getRecruiterVerificationById = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findById(req.params.recruiterId)
    .populate("user", "name email phone role status")
    .lean();

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      recruiter: formatRecruiterVerification(recruiter),
    },
  });
});

export const approveRecruiterVerification = asyncHandler(async (req, res) => {
  const recruiter = await Recruiter.findById(req.params.recruiterId);

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  recruiter.verification.status = "verified";
  recruiter.verification.verifiedAt = new Date();
  recruiter.verification.rejectionReason = undefined;
  await recruiter.save();

  await createNotification({
    recipient: recruiter.user,
    type: "verification_approved",
    title: "Company verification approved",
    message: "Your recruiter company verification has been approved.",
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/verification",
  });

  res.status(200).json({
    success: true,
    message: "Recruiter verification approved successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});

export const rejectRecruiterVerification = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason) {
    throw new ApiError(400, "Rejection reason is required.");
  }

  const recruiter = await Recruiter.findById(req.params.recruiterId);

  if (!recruiter) {
    throw new ApiError(404, "Recruiter not found.");
  }

  recruiter.verification.status = "rejected";
  recruiter.verification.verifiedAt = undefined;
  recruiter.verification.rejectionReason = reason;
  await recruiter.save();

  await createNotification({
    recipient: recruiter.user,
    type: "verification_rejected",
    title: "Company verification rejected",
    message: reason,
    entityType: "verification",
    entityId: recruiter._id,
    actionUrl: "/recruiter/verification",
  });

  res.status(200).json({
    success: true,
    message: "Recruiter verification rejected successfully.",
    data: {
      verification: recruiter.verification,
    },
  });
});
