import AdminAssignment from "../models/AdminAssignment.js";
import ApiError from "../utils/ApiError.js";

export const requireAdminAccess = (moduleName) => async (req, _res, next) => {
  try {
    if (!req.user?._id || req.user.role !== "admin") {
      return next(new ApiError(403, "Admin access required."));
    }

    const assignment = await AdminAssignment.findOne({
      adminUser: req.user._id,
      status: "active",
    }).lean();

    // Legacy/main admins created before assignment records stay Administrative.
    if (!assignment) return next();

    if (assignment.accessLevel === "administrative") return next();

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

