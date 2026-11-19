import test from "node:test";
import assert from "node:assert/strict";
import { buildIncidentFingerprint } from "../utils/operationalIncidents.js";

test("operational incidents group equivalent failures without including query strings", () => {
  const error = new Error("Database failed for person@example.com token=secret-value");
  error.stack = "Error\n at handler (C:/Projects/Job-Portal/kitchenjobs-backend/controllers/example.js:10:20)";
  const first = buildIncidentFingerprint({ error, method: "GET", path: "/api/v1/jobs", statusCode: 500, code: "DB_FAILED" });
  const second = buildIncidentFingerprint({ error, method: "GET", path: "/api/v1/jobs", statusCode: 500, code: "DB_FAILED" });
  const different = buildIncidentFingerprint({ error, method: "POST", path: "/api/v1/jobs", statusCode: 500, code: "DB_FAILED" });
  assert.equal(first, second);
  assert.notEqual(first, different);
  assert.equal(first.length, 64);
});
