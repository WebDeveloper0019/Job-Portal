import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("candidate interview coordination is bilingual, accessible and independent", async () => {
  const [page, card, hindi] = await Promise.all([
    read("../app/candidate/applications/page.jsx"),
    read("../components/candidate/InterviewCoordinationCard.jsx"),
    read("../messages/hi/ui.json"),
  ]);
  assert.match(page, /interview-coordination/);
  assert.match(card, /interviewCanAttend/);
  assert.match(hindi, /मैं आ सकता\/सकती हूँ/);
  assert.match(card, /recruiter_did_not_attend/);
  assert.match(card, /speechSynthesis/);
});

test("recruiter interview workspace exposes action and follow-up queues", async () => {
  const page = await read("../app/recruiter/interviews/page.jsx");
  assert.match(page, /Awaiting reply/);
  assert.match(page, /Needs action/);
  assert.match(page, /Follow-up/);
  assert.match(page, /candidate_did_not_attend/);
});

test("admin interview review shows aggregate metrics and no automatic penalties", async () => {
  const [report, detail] = await Promise.all([
    read("../app/kj-ops-console/reports/marketplace-health/page.jsx"),
    read("../app/kj-ops-console/applications/[id]/page.jsx"),
  ]);
  assert.match(report, /Interview attendance review queue/);
  assert.match(report, /no automatic penalties/);
  assert.match(detail, /Candidate attendance/);
  assert.match(detail, /Recruiter attendance/);
});
