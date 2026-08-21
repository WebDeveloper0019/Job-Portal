import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES } from "./categories.js";
import { INTERNSHIP_MENU } from "./internshipMegaMenu.js";
import { JOBS_MENU } from "./jobsMegaMenu.js";

test("job navigation and homepage categories put chefs first", () => {
  assert.equal(Object.values(JOBS_MENU)[0].label, "Professional Chefs");
  assert.equal(Object.values(JOBS_MENU)[0].featured[0].label, "Executive Chef");
  assert.equal(CATEGORIES[0].title, "Chef Jobs");
});

test("internship navigation puts chef training first", () => {
  assert.equal(Object.values(INTERNSHIP_MENU)[0].label, "Chef & Commis Training");
});
