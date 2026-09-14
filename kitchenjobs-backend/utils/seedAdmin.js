import "dotenv/config";
import connectDB from "../config/connectDB.js";
import User from "../models/user.model.js";
import AdminAssignment, {
  ADMIN_ASSIGNMENT_MODULES,
} from "../models/AdminAssignment.js";

await connectDB();

const existingOwner = await AdminAssignment.findOne({ isOwner: true })
  .populate("adminUser", "name email role status")
  .lean();

if (existingOwner?.adminUser) {
  await AdminAssignment.updateOne({ _id: existingOwner._id }, { $set: { title: "Supreme Admin", accessLevel: "supreme_admin", modules: ADMIN_ASSIGNMENT_MODULES, status: "active" } });
  console.log(`Supreme Admin already configured: ${existingOwner.adminUser.email}`);
  process.exit(0);
}

const configuredEmail = String(process.env.SUPREME_ADMIN_EMAIL || "").trim().toLowerCase();
if (!configuredEmail) {
  console.error("Set SUPREME_ADMIN_EMAIL to the exact owner account email before running seed:admin.");
  process.exit(1);
}
const firstActiveAdmin = await User.findOne({
  role: "admin",
  status: "active",
  ...(configuredEmail ? { email: configuredEmail } : {}),
})
  .sort({ createdAt: 1, _id: 1 })
  .select("_id name email role status")
  .lean();

if (!firstActiveAdmin) {
  console.error(
    "No active admin user found in DB. Create the main admin user in MongoDB first, then run this script."
  );
  process.exit(1);
}

await AdminAssignment.findOneAndUpdate(
  { adminUser: firstActiveAdmin._id },
  {
    $set: {
      title: "Supreme Admin",
      accessLevel: "supreme_admin",
      isOwner: true,
      modules: ADMIN_ASSIGNMENT_MODULES,
      status: "active",
      updatedBy: firstActiveAdmin._id,
    },
    $setOnInsert: {
      adminUser: firstActiveAdmin._id,
      assignedBy: firstActiveAdmin._id,
    },
  },
  { upsert: true, runValidators: true }
);

console.log(`Supreme Admin configured from DB: ${firstActiveAdmin.email}`);
process.exit(0);
