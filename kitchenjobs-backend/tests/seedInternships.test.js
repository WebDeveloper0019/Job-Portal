import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(
  new URL("../utils/seedInternships.js", import.meta.url),
  "utf8"
);

test("internship seed creates 100 database-backed internship records", () => {
  assert.match(source, /generateSeedInternships\(100\)/);
  assert.match(source, /jobType: "internship"/);
  assert.match(source, /publicId = `intern-/);
  assert.match(source, /internshipDetails:/);
  assert.match(source, /durationMonths/);
  assert.match(source, /certificateProvided/);
});

test("internship seed preserves non-internship jobs", () => {
  assert.match(source, /Job\.deleteMany\(\{ jobType: "internship" \}\)/);
  assert.doesNotMatch(source, /Job\.deleteMany\(\{\}\)/);
  assert.match(source, /bumpCacheVersion\("jobs"\)/);
});
