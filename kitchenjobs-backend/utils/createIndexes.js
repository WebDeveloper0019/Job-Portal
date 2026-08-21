import "dotenv/config";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import mongoose from "mongoose";
import connectDB from "../config/connectDB.js";

const modelsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../models"
);

try {
  const modelFiles = (await readdir(modelsDirectory)).filter((file) =>
    file.endsWith(".js")
  );
  await Promise.all(
    modelFiles.map((file) =>
      import(pathToFileURL(path.join(modelsDirectory, file)).href)
    )
  );
  await connectDB();

  const AuthOtp = mongoose.model("AuthOtp");
  const authOtpIndexes = await AuthOtp.collection.indexes();
  for (const index of authOtpIndexes) {
    const isOtpContactIndex =
      index.key?.purpose === 1 &&
      (index.key?.phone === 1 || index.key?.email === 1);
    const contactField = index.key?.phone === 1 ? "phone" : "email";
    const hasSafePartialFilter =
      index.partialFilterExpression?.[contactField]?.$type === "string";
    if (isOtpContactIndex && index.unique && !hasSafePartialFilter) {
      await AuthOtp.collection.dropIndex(index.name);
    }
  }

  const results = [];
  for (const modelName of mongoose.modelNames().sort()) {
    const model = mongoose.model(modelName);
    const created = await model.createIndexes();
    results.push({
      model: modelName,
      indexes: Array.isArray(created) ? created : [],
    });
  }

  const Job = mongoose.model("Job");
  const jobIndexes = await Job.collection.indexes();
  const textIndex = jobIndexes.find((index) =>
    Object.values(index.key || {}).includes("text")
  );
  if (!textIndex) {
    throw new Error("The required Job text-search index was not created.");
  }

  console.log(
    JSON.stringify({
      event: "database_indexes_ready",
      models: results.length,
      textIndex: textIndex.name,
      results,
    })
  );
  await mongoose.connection.close();
  process.exit(0);
} catch (error) {
  console.error("Unable to create database indexes:", error.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
}
