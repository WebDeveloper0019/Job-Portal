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
  console.log(`Main admin already configured: ${existingOwner.adminUser.email}`);
  process.exit(0);
}

const firstActiveAdmin = await User.findOne({
  role: "admin",
  status: "active",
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
      title: "Main Administrative",
      accessLevel: "administrative",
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

console.log(`Main admin owner configured from DB: ${firstActiveAdmin.email}`);
process.exit(0);
