import test from "node:test";
import assert from "node:assert/strict";

process.env.JOB_CURSOR_SECRET = "test-only-cursor-secret";

const {
  buildCursorFilter,
  buildMongoSort,
  buildNextCursor,
  decodeJobCursor,
  encodeJobCursor,
  getJobSortDefinition,
} = await import("../utils/jobCursor.js");

test("signed cursor round-trips and rejects tampering", () => {
  const cursor = encodeJobCursor({
    sort: "latest",
    publishedAt: "2026-06-23T10:00:00.000Z",
    id: "507f1f77bcf86cd799439011",
  });

  const decoded = decodeJobCursor(cursor);
  assert.equal(decoded.sort, "latest");
  assert.equal(decoded.id, "507f1f77bcf86cd799439011");
  assert.equal(
    decodeJobCursor(`${cursor.slice(0, -1)}x`),
    null
  );
});

test("latest cursor builds a stable keyset query and sort", () => {
  const definition = getJobSortDefinition("latest");
  const payload = {
    sort: "latest",
    publishedAt: "2026-06-23T10:00:00.000Z",
    id: "507f1f77bcf86cd799439011",
  };

  assert.deepEqual(buildMongoSort(definition), {
    publishedAt: -1,
    _id: -1,
  });

  const filter = buildCursorFilter(payload, definition);
  assert.equal(filter.$or.length, 2);
  assert.equal(filter.$or[0].publishedAt.$lt.toISOString(), payload.publishedAt);
  assert.equal(String(filter.$or[1]._id.$lt), payload.id);
});

test("next cursor captures all fields required by relevance sorting", () => {
  const definition = getJobSortDefinition("most_relevant");
  const cursor = buildNextCursor(
    {
      _id: "507f1f77bcf86cd799439011",
      isFeatured: true,
      applicationsCount: 42,
      publishedAt: new Date("2026-06-23T10:00:00.000Z"),
    },
    definition
  );
  const decoded = decodeJobCursor(cursor);

  assert.equal(decoded.sort, "most_relevant");
  assert.equal(decoded.isFeatured, true);
  assert.equal(decoded.applicationsCount, 42);
});
