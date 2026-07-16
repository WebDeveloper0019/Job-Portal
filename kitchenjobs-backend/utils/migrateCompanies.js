import connectDB from "../config/connectDB.js";
import Recruiter from "../models/Recruiter.js";
import Job from "../models/Job.js";
import Company from "../models/Company.js";
import { syncCompanyFromRecruiter } from "./companyWorkspace.js";

const run = async () => {
  await connectDB();
  const recruiters = await Recruiter.find({}).populate("user", "name email phone role avatar");
  let companies = 0;
  let jobs = 0;
  for (const recruiter of recruiters) {
    const company = await syncCompanyFromRecruiter(recruiter, recruiter.user);
    companies += 1;
    const result = await Job.updateMany(
      { postedBy: recruiter.user?._id || recruiter.user, companyId: { $exists: false } },
      { $set: { companyId: company._id, moderationStatus: "approved" } }
    );
    jobs += result.modifiedCount || 0;
  }
  const counts = await Job.aggregate([
    { $match: { companyId: { $exists: true }, status: "active", moderationStatus: "approved" } },
    { $group: { _id: "$companyId", count: { $sum: 1 } } },
  ]);
  await Promise.all(counts.map((row) => Company.updateOne({ _id: row._id }, { $set: { "metrics.activeJobsCount": row.count } })));
  console.log(`Company migration complete: ${companies} companies synchronized, ${jobs} jobs linked.`);
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
