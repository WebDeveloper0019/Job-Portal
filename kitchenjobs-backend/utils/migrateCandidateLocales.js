import "../config/loadEnv.js";
import connectDB from "../config/connectDB.js";
import Candidate from "../models/Candidate.js";

const applyChanges = process.argv.includes("--apply");
await connectDB();

const filter = { "settings.uiLanguage": { $nin: ["en", "hi"] } };
const affected = await Candidate.countDocuments(filter);

if (applyChanges && affected) {
  await Candidate.updateMany(filter, {
    $set: {
      "settings.uiLanguage": "en",
      "settings.uiLanguageConfirmationRequired": true,
    },
    $unset: { "settings.uiLanguageConfirmedAt": "" },
  });
}

console.log(JSON.stringify({
  mode: applyChanges ? "applied" : "dry-run",
  affectedCandidates: affected,
  replacementLocale: "en",
  requiresConfirmation: true,
}));
process.exit(0);
