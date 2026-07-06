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

    // Only the configured main Administrative admin can use fallback access.
    // Assigned admins whose assignment was removed must not become full admins.
    if (!assignment) {
      const mainAdminEmail = String(process.env.ADMIN_EMAIL || "")
        .trim()
        .toLowerCase();
      const currentEmail = String(req.user.email || "").trim().toLowerCase();

      if (mainAdminEmail && currentEmail === mainAdminEmail) return next();

      return next(
        new ApiError(
          403,
          "Your admin access is not assigned. Contact the Administrative admin."
        )
      );
    }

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

