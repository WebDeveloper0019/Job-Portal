import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(
  new URL("../controllers/masterDataController.js", import.meta.url),
  "utf8"
);

test("master-data role suggestions rank chefs before support roles", () => {
  const orderStart = source.indexOf("const DEFAULT_ROLE_SUGGESTION_ORDER");
  const chefIndex = source.indexOf('"Executive Chef"', orderStart);
  const helperIndex = source.indexOf('"Kitchen Helper"', orderStart);

  assert.ok(chefIndex > orderStart);
  assert.ok(helperIndex > chefIndex);
  assert.match(source, /roleSuggestionTier/);
});
