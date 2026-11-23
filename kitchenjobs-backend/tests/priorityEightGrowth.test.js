import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getPublicOpportunityUrl } from "../utils/googleIndexing.js";

const source = (relative) => readFile(new URL(relative, import.meta.url), "utf8");

test("Google Indexing API notifications target the canonical localized opportunity URL", () => {
  const previousSite = process.env.PUBLIC_SITE_URL;
  const previousLocale = process.env.PUBLIC_DEFAULT_LOCALE;
  process.env.PUBLIC_SITE_URL = "https://kitchenjobs.in/";
  process.env.PUBLIC_DEFAULT_LOCALE = "en";
  assert.equal(
    getPublicOpportunityUrl({ slug: "sous-chef-delhi-job-1234567890", jobType: "full_time" }),
    "https://kitchenjobs.in/en/jobs/sous-chef-delhi-job-1234567890"
  );
  assert.equal(
    getPublicOpportunityUrl({ slug: "trainee-delhi-intern-1234567890", jobType: "internship" }),
    "https://kitchenjobs.in/en/internships/trainee-delhi-intern-1234567890"
  );
  if (previousSite === undefined) delete process.env.PUBLIC_SITE_URL;
  else process.env.PUBLIC_SITE_URL = previousSite;
  if (previousLocale === undefined) delete process.env.PUBLIC_DEFAULT_LOCALE;
  else process.env.PUBLIC_DEFAULT_LOCALE = previousLocale;
});

test("expired approved opportunities expose a safe archive snapshot and active alternatives", async () => {
  const controller = await source("../controllers/jobController.js");
  assert.match(controller, /formatArchivedOpportunity/);
  assert.match(controller, /mayShowArchive/);
  assert.match(controller, /\["closed", "expired"\]/);
  assert.match(controller, /archived: mayShowArchive/);
});

test("indexing delivery has a retained audit trail and marketplace reporting", async () => {
  const [model, utility, report] = await Promise.all([
    source("../models/GoogleIndexingSubmission.js"),
    source("../utils/googleIndexing.js"),
    source("../controllers/marketplaceHealthController.js"),
  ]);
  assert.match(model, /submitted.*failed.*skipped/s);
  assert.match(model, /expireAfterSeconds/);
  assert.match(utility, /recordSubmission/);
  assert.match(report, /growthFunnel/);
  assert.match(report, /searchDiscovery/);
  assert.match(report, /failedDeliveries/);
  assert.match(report, /retention/);
  assert.match(report, /applicationsFromAlerts/);
});
