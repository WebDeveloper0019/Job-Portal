import test from "node:test";
import assert from "node:assert/strict";

const { buildJobFilterForTest, formatCompanyLinksForTest } = await import(
  "../controllers/jobController.js"
);

test("multiple job types use MongoDB $in semantics", () => {
  const filter = buildJobFilterForTest({
    jobType: "full_time,part_time",
  });

  assert.deepEqual(filter.jobType, {
    $in: ["full_time", "part_time"],
  });
});

test("multiple categories and locations are preserved", () => {
  const filter = buildJobFilterForTest({
    category: "chef,bakery",
    location: "Delhi,Mumbai",
  });

  assert.deepEqual(filter.category, {
    $in: ["chef", "bakery"],
  });
  assert.equal(filter["location.city"].$in.length, 2);
  assert.equal(filter["location.city"].$in[0].test("Delhi"), true);
  assert.equal(filter["location.city"].$in[1].test("Mumbai"), true);
});

test("multiple experience bands use OR within the experience group", () => {
  const filter = buildJobFilterForTest({
    experienceBands: "fresher,1-2,5-plus",
  });

  assert.equal(filter.$and.length, 1);
  assert.equal(filter.$and[0].$or.length, 3);
  assert.deepEqual(filter.$and[0].$or[0], {
    "experience.level": "fresher",
  });
});

test("hero experience ranges support 0-1 and 2-4 year selections", () => {
  const filter = buildJobFilterForTest({
    experienceBands: "0-1,2-4",
  });

  assert.deepEqual(filter.$and[0].$or, [
    {
      "experience.max": { $gte: 0 },
      "experience.min": { $lte: 1 },
    },
    {
      "experience.max": { $gte: 2 },
      "experience.min": { $lte: 4 },
    },
  ]);
});

test("multiple salary selections are preserved as an OR group", () => {
  const filter = buildJobFilterForTest({
    salaryMin: "10000,30000,50000",
  });

  assert.equal(filter["salary.isDisclosed"], true);
  assert.equal(filter.$and[0].$or.length, 3);
  assert.deepEqual(filter.$and[0].$or[2], {
    "salary.max": { $gte: 50000 },
  });
});

test("different groups combine with AND semantics", () => {
  const filter = buildJobFilterForTest({
    jobType: "full_time,part_time",
    category: "chef,bakery",
    experienceBands: "fresher,1-2",
  });

  assert.deepEqual(filter.jobType, {
    $in: ["full_time", "part_time"],
  });
  assert.deepEqual(filter.category, {
    $in: ["chef", "bakery"],
  });
  assert.equal(filter.$and[0].$or.length, 2);
});

test("hospitality departments map to the stored category values", () => {
  const filter = buildJobFilterForTest({
    departments: "kitchen_operations,fb_service,front_office",
  });

  assert.deepEqual(filter.category, {
    $in: ["kitchen_staff", "chef", "restaurant", "barista", "front_office"],
  });
});

test("job profiles prefer canonical roles with bounded legacy slug fallback", () => {
  const filter = buildJobFilterForTest({
    jobProfiles: "Commis Chef,Restaurant Manager",
  });

  const roleCondition = filter.$and.at(-1).$or;
  assert.deepEqual(roleCondition[0].canonicalRoleKey.$in, [
    "commis-chef",
    "restaurant-manager",
  ]);
  assert.equal(roleCondition[1].slug.$in.length, 2);
  assert.equal(roleCondition[1].slug.$in[0].test("commis-chef-delhi-123"), true);
  assert.equal(roleCondition[1].slug.$in[0].test("executive-commis-chef"), false);
});

test("canonical role filters do not depend on mutable public slugs", () => {
  const filter = buildJobFilterForTest({
    canonicalRole: "Commis Chef,Restaurant Manager",
  });

  assert.deepEqual(filter.canonicalRoleKey, {
    $in: ["commis-chef", "restaurant-manager"],
  });
});

test("salary range matches jobs whose disclosed range overlaps it", () => {
  const filter = buildJobFilterForTest({
    salaryMin: "20000",
    salaryMax: "50000",
  });

  assert.equal(filter["salary.isDisclosed"], true);
  assert.deepEqual(filter["salary.max"], { $gte: 20000 });
  assert.deepEqual(filter["salary.min"], { $lte: 50000 });
});

test("posted date creates a bounded publishedAt condition", () => {
  const before = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const filter = buildJobFilterForTest({ postedDate: "7d" });
  const after = Date.now() - 7 * 24 * 60 * 60 * 1000;

  assert.ok(filter.publishedAt.$gte instanceof Date);
  assert.ok(filter.publishedAt.$gte.getTime() >= before);
  assert.ok(filter.publishedAt.$gte.getTime() <= after);
});

test("annual salary filters compare correctly across stored salary periods", () => {
  const filter = buildJobFilterForTest({
    salaryMin: "300000",
    salaryMax: "1200000",
    salaryUnit: "annual",
  });

  assert.equal(filter["salary.isDisclosed"], true);
  assert.equal(filter.$and[0].$or.length, 4);
  assert.deepEqual(filter.$and[0].$or[0], {
    "salary.period": "yearly",
    "salary.max": { $gte: 300000 },
    "salary.min": { $lte: 1200000 },
  });
  assert.deepEqual(filter.$and[0].$or[1], {
    "salary.period": "monthly",
    "salary.max": { $gte: 25000 },
    "salary.min": { $lte: 100000 },
  });
});

test("internship duration bands filter the internship subdocument", () => {
  const filter = buildJobFilterForTest({
    jobType: "internship",
    durationBands: "2-3,6-plus",
  });

  assert.equal(filter.jobType, "internship");
  assert.deepEqual(filter.$and, [
    {
      $or: [
        { "internshipDetails.durationMonths": { $gte: 2, $lte: 3 } },
        { "internshipDetails.durationMonths": { $gte: 6 } },
      ],
    },
  ]);
});

test("public company links expose HTTPS URLs only", () => {
  assert.deepEqual(
    formatCompanyLinksForTest({
      website: "https://example.com/company",
      socialLinks: {
        linkedin: "https://linkedin.com/company/example",
        instagram: "javascript:alert(1)",
        facebook: "http://facebook.com/example",
      },
    }),
    [
      { name: "Website", href: "https://example.com/company" },
      {
        name: "LinkedIn",
        href: "https://linkedin.com/company/example",
      },
    ]
  );
});
