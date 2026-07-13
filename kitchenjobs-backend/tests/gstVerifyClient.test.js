import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidGstinFormat,
  normalizeGstin,
} from "../utils/gstVerifyClient.js";

test("normalizeGstin removes whitespace and uppercases input", () => {
  assert.equal(normalizeGstin(" 27aaaaa0000a1z5 "), "27AAAAA0000A1Z5");
});

test("isValidGstinFormat accepts a structurally valid GSTIN", () => {
  assert.equal(isValidGstinFormat("27AAAAA0000A1Z5"), true);
});

test("isValidGstinFormat rejects malformed registration numbers", () => {
  assert.equal(isValidGstinFormat("GST-123"), false);
});
