import AdminAssignment, {
  ADMIN_ASSIGNMENT_MODULES,
  SUPREME_ONLY_ADMIN_MODULES,
  assignmentBelongsToAdmin,
} from "../models/AdminAssignment.js";
import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";

const ensureOwnerAssignmentForFirstAdmin = async (adminUser) => {
  if (!adminUser?._id || adminUser.role !== "admin") return null;

  const existingOwner = await AdminAssignment.findOne({ isOwner: true }).lean();
  if (existingOwner) {
    return assignmentBelongsToAdmin(existingOwner, adminUser)
      ? existingOwner
      : null;
  }

  const configuredEmail = String(process.env.SUPREME_ADMIN_EMAIL || "").trim().toLowerCase();
  if (!configuredEmail) return null;
  const firstAdmin = await User.findOne({
    role: "admin",
    status: "active",
    email: configuredEmail,
  }).select("_id").lean();

  if (!firstAdmin || String(firstAdmin._id) !== String(adminUser._id)) {
    return null;
  }

  return AdminAssignment.findOneAndUpdate(
    { adminUser: adminUser._id },
    {
      $set: {
        title: "Supreme Admin",
        accessLevel: "supreme_admin",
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
    { returnDocument: "after", upsert: true, runValidators: true }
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

export const assignmentHasModule = (assignment, moduleName) => {
  if (!assignment?.isOwner && SUPREME_ONLY_ADMIN_MODULES.includes(moduleName)) {
    return false;
  }
  // Old non-owner "administrative" assignments were populated with every
  // module automatically. Treat them as unassigned until the RBAC migration
  // or the Supreme Admin explicitly saves a new Assigned Admin assignment.
  if (!assignment?.isOwner && ["administrative", "supreme_admin"].includes(assignment?.accessLevel)) {
    return false;
  }
  const modules = new Set(assignment?.modules || []);
  if (modules.has(moduleName)) return true;
  // Backward-compatible access until legacy `users` assignments are resaved.
  if (modules.has("users") && ["candidates", "recruiters"].includes(moduleName)) {
    return true;
  }
  return false;
};

export const requireSupremeAdmin = async (req, _res, next) => {
  try {
    if (!req.user?._id || req.user.role !== "admin") {
      return next(new ApiError(403, "Admin access required."));
    }
    const assignment = await getAdminAccessAssignment(req.user);
    if (!assignment?.isOwner || assignment.status !== "active") {
      return next(new ApiError(403, "Supreme Admin access required."));
    }
    req.adminAssignment = assignment;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireAdminEditor = async (req, _res, next) => {
  try {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    if (!req.user?._id || req.user.role !== "admin") {
      return next(new ApiError(403, "Admin access required."));
    }
    const assignment = req.adminAssignment || await getAdminAccessAssignment(req.user);
    if (!assignment || assignment.status !== "active") {
      return next(new ApiError(403, "Your admin access is not assigned."));
    }
    if (assignment.isOwner || (assignment.permissionLevel || "editor") === "editor") {
      req.adminAssignment = assignment;
      return next();
    }
    return next(new ApiError(403, "This assignment is view-only. Editor access is required to make changes."));
  } catch (error) {
    return next(error);
  }
};

export const requireAnyAdminAccess = (...moduleNames) => async (req, _res, next) => {
  try {
    if (!req.user?._id || req.user.role !== "admin") {
      return next(new ApiError(403, "Admin access required."));
    }
    const assignment = await getAdminAccessAssignment(req.user);
    if (!assignment || assignment.status !== "active") {
      return next(new ApiError(403, "Your admin access is not assigned."));
    }
    if (assignment.isOwner || moduleNames.some((name) => assignmentHasModule(assignment, name))) {
      req.adminAssignment = assignment;
      return next();
    }
    return next(new ApiError(403, "You do not have access to this admin module."));
  } catch (error) {
    return next(error);
  }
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
          "Your admin access is not assigned. Contact the Supreme Admin."
        )
      );
    }

    if (SUPREME_ONLY_ADMIN_MODULES.includes(moduleName) && !assignment.isOwner) {
      return next(
        new ApiError(
          403,
          "Only the Supreme Admin can access this module."
        )
      );
    }

    if (assignment.isOwner) {
      req.adminAssignment = assignment;
      return next();
    }

    if (assignmentHasModule(assignment, moduleName)) {
      req.adminAssignment = assignment;
      return next();
    }

    return next(
      new ApiError(
        403,
        "You do not have access to this admin module. Contact the Supreme Admin."
      )
    );
  } catch (error) {
    return next(error);
  }
};

