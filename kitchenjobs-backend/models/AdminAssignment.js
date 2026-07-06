import mongoose from "mongoose";

export const ADMIN_ASSIGNMENT_MODULES = [
  "users",
  "jobs",
  "applications",
  "recruiters",
  "verification",
  "billing",
  "notifications",
  "reports",
  "support",
  "cms",
  "settings",
];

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
      enum: ["administrative", "team_member"],
      default: "team_member",
      index: true,
    },
    isOwner: {
      type: Boolean,
      default: false,
      index: true,
    },
    modules: [
      {
        type: String,
        enum: ADMIN_ASSIGNMENT_MODULES,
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
