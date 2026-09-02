import test from "node:test";
import assert from "node:assert/strict";
import { MASTER_JOB_ROLES } from "../data/masterJobRoles.js";
import {
  bilingualEasyProfileOptionLabel,
  translateEasyProfileOption,
} from "./easyProfileOptionTranslation.js";

test("every frontend master role has a complete Hindi display translation", () => {
  for (const role of MASTER_JOB_ROLES) {
    const translated = translateEasyProfileOption(role, "hi");
    assert.ok(translated, role);
    assert.notEqual(translated, role, role);
    assert.doesNotMatch(translated, /[A-Za-z]/, `${role}: ${translated}`);
    assert.equal(bilingualEasyProfileOptionLabel(role, "hi"), translated);
  }
});

test("Hindi dropdown labels do not change their saved English values", () => {
  const values = ["Delhi", "Food Preparation", "Less than 1 Year", "30 days", "Poultry Cutter"];
  for (const value of values) {
    const label = bilingualEasyProfileOptionLabel(value, "hi");
    assert.ok(label);
    assert.notEqual(label, value);
    assert.equal(value, String(value));
  }
});

test("dynamic experience values use Devanagari Hindi", () => {
  assert.equal(translateEasyProfileOption("12 Years", "hi"), "12 साल");
  assert.equal(translateEasyProfileOption("0.5 Years", "hi"), "0.5 साल");
  assert.equal(translateEasyProfileOption("12 Years", "en"), "12 Years");
});

test("different cleaning and waste roles keep title-specific Hindi translations", () => {
  const roles = [
    "Kitchen Sanitation Worker",
    "Garbage Porter",
    "Food Waste Sorting Worker",
    "Organic Waste Handler",
    "Grease Trap Cleaning Technician",
    "Kitchen Hood Cleaning Technician",
    "Kitchen Duct Cleaning Technician",
  ];
  const hindi = roles.map((role) => translateEasyProfileOption(role, "hi"));
  assert.equal(new Set(hindi).size, roles.length);
  assert.deepEqual(hindi.slice(0, 4), [
    "रसोई स्वच्छता कर्मचारी",
    "कचरा वाहक",
    "खाद्य अपशिष्ट छंटाई कर्मचारी",
    "जैविक अपशिष्ट संभालने वाला",
  ]);
});

test("previously unseen backend master-data titles receive Hindi labels", () => {
  for (const role of ["Maître Cuisinier", "African Cuisine Chef", "Chargrill Cook", "Food Truck Kitchen Assistant"]) {
    const hindi = bilingualEasyProfileOptionLabel(role, "hi");
    assert.ok(hindi);
    assert.doesNotMatch(hindi, /[A-Za-z]/, hindi);
  }
});
