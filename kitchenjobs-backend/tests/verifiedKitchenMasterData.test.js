import assert from "node:assert/strict";
import test from "node:test";

import {
  loadVerifiedKitchenMasterData,
  verifiedKitchenRoles,
  verifiedKitchenSkills,
} from "../utils/verifiedKitchenMasterData.js";

test("verified kitchen master data loads every unique role", () => {
  const { roles } = loadVerifiedKitchenMasterData();
  assert.equal(roles.length, 631);
  assert.equal(new Set(roles.map(({ name }) => name.toLowerCase())).size, 631);
  assert.ok(roles.every(({ verified, source }) => verified && source === "imported"));
});

test("verified kitchen roles keep chef roles first and preserve source metadata", () => {
  const firstNonChef = verifiedKitchenRoles.findIndex(({ metadata }) => !metadata.categories.includes("chef"));
  const lastChef = verifiedKitchenRoles.findLastIndex(({ metadata }) => metadata.categories.includes("chef"));

  assert.ok(firstNonChef > 0);
  assert.ok(lastChef < firstNonChef);

  const kitchenHelper = verifiedKitchenRoles.find(({ name }) => name === "Kitchen Helper");
  assert.deepEqual(kitchenHelper.metadata.categories, ["kitchen_staff"]);
  assert.equal(kitchenHelper.metadata.sourceCategory, "Kitchen Stewarding");
  assert.ok(kitchenHelper.metadata.workSettings.includes("Cloud Kitchen"));
  assert.ok(kitchenHelper.metadata.skills.includes("Basic Food Safety"));
});

test("skills are derived from the verified role records without duplicates", () => {
  assert.ok(verifiedKitchenSkills.length > 0);
  assert.equal(
    new Set(verifiedKitchenSkills.map(({ name }) => name.toLowerCase())).size,
    verifiedKitchenSkills.length
  );
  assert.ok(verifiedKitchenSkills.some(({ name }) => name === "Food Safety"));
});
