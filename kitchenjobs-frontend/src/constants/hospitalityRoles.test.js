import test from "node:test";
import assert from "node:assert/strict";
import {
  HOSPITALITY_INTERNSHIP_TITLES,
  HOSPITALITY_JOB_TITLES,
} from "./hospitalityRoles.js";

test("job catalogue covers the complete kitchen workforce", () => {
  for (const title of [
    "Dishwasher",
    "Kitchen Cleaner",
    "Momos Maker",
    "Chaat Maker",
    "Pani Puri Maker",
    "Dosa Maker",
    "Tea Maker",
    "Juice Maker",
    "Street Food Cook",
    "Food Cart Cook",
    "Room Attendant",
    "Kitchen Porter",
    "Line Cook",
    "Commis Chef",
    "Sous Chef",
    "Executive Chef",
    "Garde Manger",
    "Sushi Chef",
    "Institutional Cook",
    "Flight Kitchen Cook",
    "Assistant Butcher",
    "Pastry Assistant",
    "Kitchen Operations Manager",
    "Food Cost Analyst",
    "Kitchen Hygiene Supervisor",
  ]) {
    assert.ok(HOSPITALITY_JOB_TITLES.includes(title), `${title} is missing`);
  }
  assert.equal(
    new Set(HOSPITALITY_JOB_TITLES).size,
    HOSPITALITY_JOB_TITLES.length
  );
});

test("chef roles are presented before support roles", () => {
  assert.match(HOSPITALITY_JOB_TITLES[0], /chef|commis|sous/i);
  assert.ok(
    HOSPITALITY_JOB_TITLES.indexOf("Executive Chef") <
      HOSPITALITY_JOB_TITLES.indexOf("Kitchen Helper")
  );
});

test("internship catalogue includes practical local-role training", () => {
  for (const title of [
    "Kitchen Helper Trainee",
    "Momos Making Trainee",
    "Chinese Fast Food Trainee",
    "Street Food Operations Trainee",
    "Chaat Preparation Trainee",
    "Dosa Making Trainee",
    "Food Packing Intern",
    "Cook Trainee",
    "Butchery Trainee",
    "Cold Kitchen Trainee",
    "Kitchen Hygiene Intern",
    "Flight Kitchen Intern",
  ]) {
    assert.ok(HOSPITALITY_INTERNSHIP_TITLES.includes(title), `${title} is missing`);
  }
});
