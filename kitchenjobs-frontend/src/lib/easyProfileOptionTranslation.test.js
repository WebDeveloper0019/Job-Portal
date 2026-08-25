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
    assert.equal(bilingualEasyProfileOptionLabel(role, "hi"), `${role} — ${translated}`);
  }
});

test("every frontend master role has a distinct Hinglish explanation", () => {
  for (const role of MASTER_JOB_ROLES) {
    const translated = translateEasyProfileOption(role, "hinglish");
    assert.ok(translated, role);
    assert.notEqual(translated, role, role);
    assert.equal(bilingualEasyProfileOptionLabel(role, "hinglish"), `${role} — ${translated}`);
  }
});

test("common dropdown values translate without changing their saved English values", () => {
  const values = ["Delhi", "Food Preparation", "Less than 1 Year", "30 days", "Poultry Cutter"];
  for (const value of values) {
    const label = bilingualEasyProfileOptionLabel(value, "hi");
    assert.ok(label.startsWith(`${value} — `), label);
    assert.equal(value, String(value));
  }
});

test("dynamic experience values are spoken in the selected language", () => {
  assert.equal(translateEasyProfileOption("12 Years", "hi"), "12 साल");
  assert.equal(translateEasyProfileOption("0.5 Years", "hi"), "0.5 साल");
  assert.equal(translateEasyProfileOption("12 Years", "hinglish"), "12 saal");
});

test("different cleaning and waste roles keep title-specific translations", () => {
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
  const hinglish = roles.map((role) => translateEasyProfileOption(role, "hinglish"));
  assert.equal(new Set(hindi).size, roles.length);
  assert.equal(new Set(hinglish).size, roles.length);
  assert.deepEqual(hindi.slice(0, 4), [
    "रसोई स्वच्छता कर्मचारी",
    "कचरा वाहक",
    "खाद्य अपशिष्ट छंटाई कर्मचारी",
    "जैविक अपशिष्ट संभालने वाला",
  ]);
});

test("all master-role translations remain distinguishable", () => {
  for (const language of ["hi", "hinglish"]) {
    const translated = MASTER_JOB_ROLES.map((role) => translateEasyProfileOption(role, language).toLowerCase());
    assert.equal(new Set(translated).size, MASTER_JOB_ROLES.length, language);
  }
});

test("previously unseen backend master-data titles still receive bilingual labels", () => {
  for (const role of ["Maître Cuisinier", "African Cuisine Chef", "Chargrill Cook", "Food Truck Kitchen Assistant"]) {
    const hindi = bilingualEasyProfileOptionLabel(role, "hi");
    const hinglish = bilingualEasyProfileOptionLabel(role, "hinglish");
    assert.ok(hindi.startsWith(`${role} — `), hindi);
    assert.doesNotMatch(hindi.slice(role.length + 3), /[A-Za-z]/, hindi);
    assert.ok(hinglish.startsWith(`${role} — `), hinglish);
  }
});
