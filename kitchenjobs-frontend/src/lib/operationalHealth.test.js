import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/kj-ops-console/settings/operational-health/page.jsx", import.meta.url), "utf8");
const sidebar = readFileSync(new URL("../layout/AppSidebar.jsx", import.meta.url), "utf8");

test("Supreme Admin operational health exposes integration and worker status without credential fields", () => {
  assert.match(page, /\/admin\/settings\/operational-health/);
  assert.match(page, /Credentials are never displayed/);
  assert.match(page, /Background workers/);
  assert.match(page, /Critical incidents/);
  assert.doesNotMatch(page, /ACCESS_KEY|WORKING_KEY|API_KEY|SECRET_ACCESS/);
  assert.match(sidebar, /Operational Health/);
});
