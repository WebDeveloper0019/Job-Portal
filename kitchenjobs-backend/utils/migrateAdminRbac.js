import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import User from "../models/user.model.js";
import AdminAssignment, { ADMIN_ASSIGNMENT_MODULES, ASSIGNED_ADMIN_MODULES } from "../models/AdminAssignment.js";

await connectDB();

const supremeEmail = String(process.env.SUPREME_ADMIN_EMAIL || "").trim().toLowerCase();
if (!supremeEmail) throw new Error("Set SUPREME_ADMIN_EMAIL to the exact existing admin email before running this migration.");
const confirmedEmail = String(process.env.CONFIRM_SUPREME_ADMIN_EMAIL || "").trim().toLowerCase();
if (confirmedEmail !== supremeEmail) {
  throw new Error("Set CONFIRM_SUPREME_ADMIN_EMAIL to the same exact email to authorize this one-time ownership migration.");
}

const supremeUser = await User.findOne({ email: supremeEmail, role: "admin", status: "active" }).select("_id email");
if (!supremeUser) throw new Error(`Active admin not found for SUPREME_ADMIN_EMAIL=${supremeEmail}`);

const session = await mongoose.startSession();
let staffCount = 0;
try {
  await session.withTransaction(async () => {
    const staffAssignments = await AdminAssignment.find({ adminUser: { $ne: supremeUser._id } }).session(session);
    staffCount = staffAssignments.length;
    for (const assignment of staffAssignments) {
      const legacyImplicitFullAccess = ["administrative", "supreme_admin"].includes(assignment.accessLevel);
      const modules = legacyImplicitFullAccess
        ? []
        : [...new Set((assignment.modules || []).flatMap((moduleName) => moduleName === "users" ? ["candidates", "recruiters"] : [moduleName]))]
          .filter((moduleName) => ASSIGNED_ADMIN_MODULES.includes(moduleName));
      assignment.isOwner = false;
      assignment.accessLevel = "assigned_admin";
      assignment.modules = modules;
      await assignment.save({ session });
    }

    await AdminAssignment.findOneAndUpdate(
      { adminUser: supremeUser._id },
      { $set: { title: "Supreme Admin", accessLevel: "supreme_admin", isOwner: true, modules: ADMIN_ASSIGNMENT_MODULES, status: "active", updatedBy: supremeUser._id }, $setOnInsert: { assignedBy: supremeUser._id } },
      { upsert: true, runValidators: true, session }
    );
    await User.updateMany({ role: "admin" }, { $inc: { tokenVersion: 1 } }, { session });
  });
} finally {
  await session.endSession();
}
await AdminAssignment.syncIndexes();
console.log(`RBAC migration complete. Supreme Admin: ${supremeUser.email}. Assigned Admin records: ${staffCount}. All admin sessions revoked.`);
process.exit(0);
