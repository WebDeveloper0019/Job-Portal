import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { assessJobRisk, ENFORCEMENT_ACTIONS, REPORT_CATEGORIES } from "../utils/trustSafety.js";

test("job risk checks identify payment scams and private credential requests", () => {
  const result = assessJobRisk({
    title: "Hotel chef",
    description: "Guaranteed selection. Pay Rs 2000 registration fee and share OTP on WhatsApp only.",
    salary: { max: 60_000, period: "monthly" },
  });
  assert.equal(result.requiresReview, true);
  assert.equal(result.level, "critical");
  assert.ok(result.findings.some((item) => item.code === "payment_request"));
  assert.ok(result.findings.some((item) => item.code === "financial_credentials"));
});

test("ordinary hospitality job remains low risk", () => {
  const result = assessJobRisk({
    title: "Commis Chef",
    description: "Prepare ingredients, maintain hygiene and assist the senior chef during service.",
    salary: { max: 35_000, period: "monthly" },
  });
  assert.equal(result.requiresReview, false);
  assert.equal(result.level, "low");
  assert.deepEqual(result.findings, []);
});

test("duplicate listings and abnormal posting frequency are review signals", () => {
  const result = assessJobRisk(
    { title: "Cook", description: "Prepare food safely for restaurant guests." },
    { duplicateRecently: true, recentPostingCount: 25 }
  );
  assert.equal(result.requiresReview, true);
  assert.ok(result.findings.some((item) => item.code === "recent_duplicate"));
  assert.ok(result.findings.some((item) => item.code === "high_posting_frequency"));
});

test("reporting and enforcement vocabularies are explicit and bounded", () => {
  assert.ok(REPORT_CATEGORIES.includes("payment_request"));
  assert.ok(ENFORCEMENT_ACTIONS.includes("warning"));
  assert.ok(ENFORCEMENT_ACTIONS.includes("permanent_block"));
  assert.equal(ENFORCEMENT_ACTIONS.includes("automatic_block"), false);
});

test("enforcement requires admin confirmation and reports do not auto-punish", () => {
  const controller = fs.readFileSync(new URL("../controllers/adminController.js", import.meta.url), "utf8");
  const reportController = fs.readFileSync(new URL("../controllers/trustSafetyController.js", import.meta.url), "utf8");
  assert.match(controller, /confirm the enforcement action/i);
  assert.match(controller, /writeAdminAuditLog/);
  assert.doesNotMatch(reportController, /status\s*=\s*["']blocked["']/);
  assert.match(reportController, /already reported this concern/i);
});
