import mongoose from "mongoose";

export const ADMIN_ASSIGNMENT_MODULES = [
  "dashboard",
  "candidates",
  "recruiters",
  "jobs",
  "applications",
  "verification",
  "billing",
  "notifications",
  "reports",
  "support",
  "cms",
  "master_data",
  "audit_logs",
  "admin_management",
  "settings",
];

export const SUPREME_ONLY_ADMIN_MODULES = [
  "admin_management",
  "settings",
  "audit_logs",
];
export const ASSIGNED_ADMIN_MODULES = ADMIN_ASSIGNMENT_MODULES.filter(
  (moduleName) => !SUPREME_ONLY_ADMIN_MODULES.includes(moduleName)
);

// Kept only so existing records can be migrated without failing validation.
// New assignments never receive these values.
export const LEGACY_ADMIN_ASSIGNMENT_MODULES = ["users"];

export const assignmentBelongsToAdmin = (assignment, adminUser) =>
  Boolean(
    assignment?.adminUser &&
      adminUser?._id &&
      String(assignment.adminUser) === String(adminUser._id)
  );

const adminAssignmentSchema = new mongoose.Schema(
  {
    adminUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Operations assignment",
    },
    accessLevel: {
      type: String,
      enum: ["supreme_admin", "assigned_admin", "administrative", "team_member"],
      default: "assigned_admin",
      index: true,
    },
    isOwner: {
      type: Boolean,
      default: false,
    },
    canDeleteUsers: {
      type: Boolean,
      default: false,
    },
    permissionLevel: {
      type: String,
      enum: ["viewer", "editor"],
      default: "editor",
      index: true,
    },
    modules: [
      {
        type: String,
        enum: [...ADMIN_ASSIGNMENT_MODULES, ...LEGACY_ADMIN_ASSIGNMENT_MODULES],
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

adminAssignmentSchema.index({ status: 1, updatedAt: -1 });
adminAssignmentSchema.index({ modules: 1 });
adminAssignmentSchema.index(
  { isOwner: 1 },
  {
    unique: true,
    partialFilterExpression: { isOwner: true },
  }
);

const AdminAssignment = mongoose.model("AdminAssignment", adminAssignmentSchema);

export default AdminAssignment;
