import AdminAssignment from "../models/AdminAssignment.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { ADMIN_ASSIGNMENT_MODULES } from "../models/AdminAssignment.js";

const ensureOwnerAssignmentForFirstAdmin = async (adminUser) => {
  if (!adminUser?._id || adminUser.role !== "admin") return null;

  const existingOwner = await AdminAssignment.findOne({ isOwner: true }).lean();
  if (existingOwner) return existingOwner;

  const firstAdmin = await User.findOne({
    role: "admin",
    status: "active",
  })
    .sort({ createdAt: 1, _id: 1 })
    .select("_id")
    .lean();

  if (!firstAdmin || String(firstAdmin._id) !== String(adminUser._id)) {
    return null;
  }

  return AdminAssignment.findOneAndUpdate(
    { adminUser: adminUser._id },
    {
      $set: {
        title: "Main Administrative",
        accessLevel: "administrative",
        isOwner: true,
        modules: ADMIN_ASSIGNMENT_MODULES,
        status: "active",
        updatedBy: adminUser._id,
      },
      $setOnInsert: {
        adminUser: adminUser._id,
        assignedBy: adminUser._id,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).lean();
};

export const getAdminAccessAssignment = async (adminUser) => {
  if (!adminUser?._id || adminUser.role !== "admin") return null;
  return (
    (await AdminAssignment.findOne({
      adminUser: adminUser._id,
      status: "active",
    }).lean()) || (await ensureOwnerAssignmentForFirstAdmin(adminUser))
  );
};

export const requireAdminAccess = (moduleName) => async (req, _res, next) => {
  try {
    if (!req.user?._id || req.user.role !== "admin") {
      return next(new ApiError(403, "Admin access required."));
    }

    const assignment = await getAdminAccessAssignment(req.user);

    if (!assignment) {
      return next(
        new ApiError(
          403,
          "Your admin access is not assigned. Contact the Administrative admin."
        )
      );
    }

    if (moduleName === "settings" && !assignment.isOwner) {
      return next(
        new ApiError(
          403,
          "Only the main Administrative admin can access platform settings."
        )
      );
    }

    if (assignment.isOwner || assignment.accessLevel === "administrative") return next();

    if (assignment.modules?.includes(moduleName)) return next();

    return next(
      new ApiError(
        403,
        "You do not have access to this admin module. Contact the Administrative admin."
      )
    );
  } catch (error) {
    return next(error);
  }
};

