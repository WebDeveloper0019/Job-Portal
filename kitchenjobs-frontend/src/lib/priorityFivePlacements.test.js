import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "src");
const source = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("candidate applications provide simple bilingual offer and joining actions", () => {
  const card = source("components/candidate/PlacementOutcomeCard.jsx");
  const english = JSON.parse(source("messages/en/ui.json"));
  const hindi = JSON.parse(source("messages/hi/ui.json"));
  assert.match(card, /accept_offer/);
  assert.match(card, /confirm_joined/);
  assert.match(card, /employer_did_not_honour/);
  assert.ok(english.ui.placementStatusVerified);
  assert.ok(hindi.ui.placementStatusVerified);
});

test("recruiter records an offer and private notes separately", () => {
  const page = source("app/recruiter/applications/[applicationId]/page.jsx");
  assert.match(page, /Record offer and notify candidate/);
  assert.match(page, /privateNote/);
  assert.match(page, /Never shown to the candidate/);
  assert.match(page, /confirm_joining/);
});

test("admin marketplace health separates verified hires and disputed outcomes", () => {
  const report = source("app/kj-ops-console/reports/marketplace-health/page.jsx");
  const detail = source("app/kj-ops-console/applications/[id]/page.jsx");
  assert.match(report, /Verified placements/);
  assert.match(report, /Verified hires/);
  assert.match(report, /Placement outcome review queue/);
  assert.match(detail, /Independent candidate and recruiter confirmations/);
  assert.match(detail, /Authorized admin only/);
});
