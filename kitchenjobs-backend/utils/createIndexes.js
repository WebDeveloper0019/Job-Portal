import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";

try {
  await connectDB();
  const createdIndexes = await Job.createIndexes();
  const indexes = await Job.collection.indexes();
  const textIndex = indexes.find((index) =>
    Object.values(index.key || {}).includes("text")
  );

  if (!textIndex) {
    throw new Error("The required Job text-search index was not created.");
  }

  console.log(
    `Job indexes are ready. Text index: ${textIndex.name}. ` +
      `Created/confirmed: ${
        Array.isArray(createdIndexes) && createdIndexes.length
          ? createdIndexes.join(", ")
          : "none"
      }.`
  );
  await mongoose.connection.close();
  process.exit(0);
} catch (error) {
  console.error("Unable to create job indexes:", error.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
}
