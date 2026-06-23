import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";

try {
  await connectDB();
  await Job.createIndexes();
  console.log("Job indexes created successfully.");
  await mongoose.connection.close();
  process.exit(0);
} catch (error) {
  console.error("Unable to create job indexes:", error.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
}
