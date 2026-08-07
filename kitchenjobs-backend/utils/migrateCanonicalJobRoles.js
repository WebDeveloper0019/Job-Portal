import "../config/loadEnv.js";
import connectDB from "../config/connectDB.js";
import Job from "../models/Job.js";
import MasterData from "../models/MasterData.js";
import { getCanonicalRoleKey } from "./jobPostingValidation.js";

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\p{L}]+/gu, " ")
    .trim();

const applyChanges = process.argv.includes("--apply");

await connectDB();

const roles = await MasterData.find({ type: "job_role", active: true }).lean();
const roleByTitle = new Map();
for (const role of roles) {
  const names = [role.name, ...(role.metadata?.aliases || [])];
  for (const name of names) {
    const key = normalize(name);
    if (key && !roleByTitle.has(key)) roleByTitle.set(key, role);
  }
}

const jobs = await Job.find({
  $or: [
    { canonicalRoleId: { $exists: false } },
    { canonicalRoleId: null },
    { canonicalRoleKey: { $in: [null, ""] } },
  ],
}).select("title");

const operations = [];
for (const job of jobs) {
  const role = roleByTitle.get(normalize(job.title));
  if (!role) continue;
  operations.push({
    updateOne: {
      filter: { _id: job._id },
      update: {
        $set: {
          canonicalRoleId: role._id,
          canonicalRoleKey: getCanonicalRoleKey(role),
          canonicalRoleName: role.name,
          titleMode: "catalog",
          customTitle: "",
        },
      },
    },
  });
}

if (applyChanges && operations.length) {
  await Job.bulkWrite(operations, { ordered: false });
}

console.log(
  JSON.stringify({
    mode: applyChanges ? "applied" : "dry-run",
    legacyJobs: jobs.length,
    exactMatches: operations.length,
    unmatched: jobs.length - operations.length,
  })
);
process.exit(0);
