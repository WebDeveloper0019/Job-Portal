import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/kj-ops-console/settings/incidents/page.jsx", import.meta.url), "utf8");
const sidebar = readFileSync(new URL("../layout/AppSidebar.jsx", import.meta.url), "utf8");

test("Supreme Admin can review grouped production incidents without request payloads", () => {
  assert.match(page, /\/admin\/settings\/incidents/);
  assert.match(page, /Request bodies and credentials are not stored/);
  assert.match(page, /Acknowledge/);
  assert.match(page, /Resolve/);
  assert.match(sidebar, /Production Incidents/);
});
