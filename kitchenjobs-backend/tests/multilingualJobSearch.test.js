import test from "node:test";
import assert from "node:assert/strict";
import { normalizeJobSearchTerm, resolveCanonicalRoleFromSearch } from "../utils/multilingualJobSearch.js";

test("multilingual job aliases resolve to canonical role keys", () => {
  assert.equal(resolveCanonicalRoleFromSearch("Kitchen helper"), "kitchen-assistant");
  assert.equal(resolveCanonicalRoleFromSearch("किचन हेल्पर"), "kitchen-assistant");
  assert.equal(resolveCanonicalRoleFromSearch("rasoi sahayak"), "kitchen-assistant");
  assert.equal(resolveCanonicalRoleFromSearch("हलवाई"), "halwai");
  assert.equal(resolveCanonicalRoleFromSearch("रसोइया"), "cook");
});

test("search normalization preserves original scripts while normalizing spacing", () => {
  assert.equal(normalizeJobSearchTerm("  किचन—हेल्पर  "), "किचन हेल्पर");
  assert.equal(normalizeJobSearchTerm("COOK Helper"), "cook helper");
});
