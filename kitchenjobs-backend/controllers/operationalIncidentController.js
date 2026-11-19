import OperationalIncident from "../models/OperationalIncident.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

export const getOperationalIncidents = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
  const status = ["open", "acknowledged", "resolved"].includes(req.query.status) ? req.query.status : undefined;
  const filter = status ? { status } : {};
  const [incidents, total] = await Promise.all([
    OperationalIncident.find(filter).sort({ lastSeenAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    OperationalIncident.countDocuments(filter),
  ]);
  res.status(200).json({ success: true, data: { incidents, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } } });
});

export const updateOperationalIncident = asyncHandler(async (req, res) => {
  const status = String(req.body?.status || "");
  if (!new Set(["open", "acknowledged", "resolved"]).has(status)) {
    throw new ApiError(400, "Choose open, acknowledged or resolved.");
  }
  const now = new Date();
  const update = { status };
  if (status === "acknowledged") Object.assign(update, { acknowledgedAt: now, acknowledgedBy: req.user?._id, resolvedAt: null, resolvedBy: null });
  if (status === "resolved") Object.assign(update, { resolvedAt: now, resolvedBy: req.user?._id });
  if (status === "open") Object.assign(update, { acknowledgedAt: null, acknowledgedBy: null, resolvedAt: null, resolvedBy: null });
  const incident = await OperationalIncident.findByIdAndUpdate(req.params.incidentId, { $set: update }, { returnDocument: "after", runValidators: true });
  if (!incident) throw new ApiError(404, "Operational incident not found.");
  res.status(200).json({ success: true, message: `Incident marked ${status}.`, data: { incident } });
});
