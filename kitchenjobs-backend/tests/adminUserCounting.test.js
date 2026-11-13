import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("platform user statistics exclude administrative staff accounts", async () => {
  const [controller, reportPage] = await Promise.all([
    read("../controllers/adminController.js"),
    read("../../kitchenjobs-frontend/src/app/kj-ops-console/reports/users/page.jsx"),
  ]);

  assert.match(
    controller,
    /const PLATFORM_USER_ROLES = \["candidate", "recruiter"\]/
  );
  assert.match(
    controller,
    /User\.countDocuments\(\{ role: \{ \$in: PLATFORM_USER_ROLES \}, \.\.\.liveAccountFilter \}\)/
  );
  assert.match(
    controller,
    /\$match: \{ role: \{ \$in: PLATFORM_USER_ROLES \}, status: \{ \$in: \["active", "blocked"\] \} \}/
  );
  assert.doesNotMatch(
    reportPage,
    /roles\.admin/
  );
});
