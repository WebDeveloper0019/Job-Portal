import "../config/loadEnv.js";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import User from "../models/user.model.js";
import { reconcileDeletedAccountData } from "../utils/accountDeletion.js";

await connectDB();

const apply = process.argv.includes("--apply");
const users = await User.find({
  role: { $in: ["candidate", "recruiter"] },
  status: "deleted",
}).select("_id role status");

console.log(`${users.length} permanently deleted account(s) require a privacy reconciliation check.`);
if (!apply) {
  console.log("Dry run only. Re-run with --apply to reconcile related operational data.");
  await mongoose.disconnect();
  process.exit(0);
}

let completed = 0;
for (const user of users) {
  if (await reconcileDeletedAccountData(user)) completed += 1;
}

console.log(`Reconciled ${completed} permanently deleted account(s).`);
await mongoose.disconnect();
